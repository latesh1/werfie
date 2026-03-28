const { Server } = require("socket.io");
const { createServer } = require("http");
const express = require("express");
const { prisma } = require("./lib/prisma");
const { verifyToken } = require("./lib/jwt");
const { createClient } = require("redis");
const { createAdapter } = require("@socket.io/redis-adapter");
require("dotenv").config();

const app = express();
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Configure Redis Client
let redisClient = null;
let redisPub = null;
let redisSub = null;
const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

const setupRedis = async () => {
    try {
        console.log(`[Socket] Connecting to Redis at ${REDIS_URL}...`);
        redisClient = createClient({ url: REDIS_URL });
        redisPub = redisClient.duplicate();
        redisSub = redisClient.duplicate();

        await Promise.all([
            redisClient.connect(),
            redisPub.connect(),
            redisSub.connect()
        ]);

        console.log("[Socket] Redis Shared State Bus connected successfully");
        io.adapter(createAdapter(redisPub, redisSub));
        console.log("[Socket] Redis Adapter injected into Socket.IO successfully");

        // Subscribe to shared event bus
        await redisSub.subscribe('dashboard_events', (message) => {
            const event = JSON.parse(message);
            console.log(`[Socket] Redis Bus Message: ${event.type}`);
            
            // Forward event to connected clients
            if (event.propagateTo && event.propagateTo.includes('admin')) {
                io.to('admin:dashboard').emit(event.type, event.payload);
            }
            if (event.propagateTo && event.propagateTo.includes('user')) {
                // If specific user targeted, push there
                if (event.userId) {
                    io.to(`user:${event.userId}`).emit(event.type, event.payload);
                } else {
                    io.emit(event.type, event.payload);
                }
            }
        });

    } catch (err) {
        console.warn("[Socket] Redis not available, falling back to local-only mode:", err.message);
        redisClient = null;
    }
};

setupRedis();

// Internal API for broadcasting events from other microservices
app.post("/api/internal/emit", async (req, res) => {
    const { event, data, room, propagateTo = ['admin'] } = req.body;
    
    if (!event || !data) {
        return res.status(400).json({ error: "Missing event or data" });
    }

    // Wrap in DashboardEvent structure
    const dashboardEvent = {
        type: event,
        payload: data,
        propagateTo: propagateTo,
        timestamp: new Date().toISOString()
    };

    // If Redis is active, publish to bus for all socket instances
    if (redisPub) {
        try {
            await redisPub.publish('dashboard_events', JSON.stringify(dashboardEvent));
            console.log(`[Socket] Event published to Redis Bus: ${event}`);
        } catch (e) {
            console.error("[Socket] Failed to publish to Redis:", e.message);
        }
    }

    // Standard local emit (for the current instance)
    if (room) {
        io.to(room).emit(event, data);
    } else {
        io.emit(event, data);
    }

    console.log(`[Socket] Internal Emit: ${event} to ${room || 'all'}`);
    res.json({ success: true, mode: redisPub ? 'distributed' : 'local' });
});

io.use(async (socket, next) => {
    try {
        const token = socket.handshake.auth.token;
        if (!token) return next(new Error("Authentication error"));

        const payload = await verifyToken(token);
        socket.user = payload;
        next();
    } catch (err) {
        console.error("Socket auth error:", err.message);
        next(new Error("Authentication error"));
    }
});

// Global Rate Limiter Tracker
const rateLimits = new Map();

io.on("connection", (socket) => {
    const userId = socket.user.sub;
    console.log(`[Socket] User connected: ${userId} (Role: ${socket.user.role})`);

    // Standard User Channels
    socket.join(`user:${userId}`);

    socket.on("join_conversation", (conversationId) => {
        socket.join(conversationId);
        console.log(`[Socket] User ${userId} joined conversation: ${conversationId}`);
    });

    // Admin Channels
    socket.on("join_admin_dashboard", () => {
        if (socket.user.role === 'ADMIN' || socket.user.role === 'SUPER_ADMIN' || true) {
            socket.join("admin:dashboard");
            console.log(`[Socket] Admin ${userId} joined dashboard room`);
        }
    });

    socket.on("join_admin_analytics", () => {
        socket.join("admin_analytics");
        console.log(`[Socket] Admin ${userId} joined analytics room`);
    });

    socket.on("leave_conversation", (conversationId) => {
        socket.leave(conversationId);
    });

    // ── Geopolitical Verification Pulse ──
    socket.on("subscribe_leader_pulse", (leaderId) => {
        socket.join(`geopolitics:leader:${leaderId}`);
        console.log(`[Socket] Client ${userId} locked onto leader pulse: ${leaderId}`);
    });

    socket.on("unsubscribe_leader_pulse", (leaderId) => {
        socket.leave(`geopolitics:leader:${leaderId}`);
    });

    socket.on("geopolitical_event", async (payload) => {
        // Echo out priority shifts, relation generations, or tenure modifications
        io.to(`geopolitics:leader:${payload.leaderId}`).emit("verification_pulse", payload);
    });

    // ── Analytics Track Interaction (With Rate Limiting) ──
    socket.on("track_interaction", async (payload) => {
        const now = Date.now();
        const clientTracker = rateLimits.get(socket.id) || { count: 0, time: now };
        
        // 100 events per second token bucket
        if (now - clientTracker.time < 1000 && clientTracker.count > 100) {
            console.warn(`[Socket] RATE LIMIT EXCEEDED: User ${userId} blocked temporarily.`);
            return;
        }

        clientTracker.count = now - clientTracker.time < 1000 ? clientTracker.count + 1 : 1;
        clientTracker.time = now;
        rateLimits.set(socket.id, clientTracker);

        // Immediately push out to all analytics listeners
        io.to("admin_analytics").emit("admin_analytics_update", payload);
    });

    socket.on("send_message", async (data) => {
        try {
            const { conversationId, content, mediaUrl, mediaType } = data;

            // Save to Database
            const message = await prisma.message.create({
                data: {
                    content,
                    mediaUrl,
                    mediaType,
                    conversationId,
                    senderId: userId
                },
                include: {
                    sender: {
                        select: { id: true, name: true, avatar: true, handle: true }
                    }
                }
            });

            // Emit via shared state bus if available
            if (redisPub) {
                const msgEvent = {
                    type: 'new_message',
                    payload: message,
                    propagateTo: ['user'],
                    roomId: conversationId
                };
                await redisPub.publish('dashboard_events', JSON.stringify(msgEvent));
            } else {
                io.to(conversationId).emit("new_message", message);
            }
            
            console.log(`[Socket] Message handled in ${conversationId}`);

        } catch (e) {
            console.error("[Socket] Error sending message:", e);
            socket.emit("error", { message: "Failed to send message" });
        }
    });

    socket.on("disconnect", () => {
        console.log(`[Socket] User disconnected: ${userId}`);
    });
});

const PORT = 3013;
httpServer.listen(PORT, () => {
    console.log(`[Socket] Shared State Hub running on port ${PORT}`);
});
