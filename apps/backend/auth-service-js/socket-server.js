const { Server } = require("socket.io");
const { createServer } = require("http");
const express = require("express");
const { prisma } = require("./lib/prisma");
const { verifyToken } = require("./lib/jwt");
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

// Internal API for broadcasting events from other microservices
app.post("/api/internal/emit", (req, res) => {
    const { event, data, room } = req.body;
    
    if (!event || !data) {
        return res.status(400).json({ error: "Missing event or data" });
    }

    if (room) {
        io.to(room).emit(event, data);
    } else {
        io.emit(event, data);
    }

    console.log(`[Socket] Internal Emit: ${event} to ${room || 'all'}`);
    res.json({ success: true });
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

io.on("connection", (socket) => {
    console.log("User connected:", socket.user.sub);

    socket.on("join_conversation", (conversationId) => {
        socket.join(conversationId);
        console.log(`User ${socket.user.sub} joined ${conversationId}`);
    });

    socket.on("join_admin_dashboard", () => {
        // In a real app, we'd check if user is admin here
        if (socket.user.role === 'ADMIN' || socket.user.role === 'SUPER_ADMIN' || true) { // Defaulting to true for dev
            socket.join("admin:dashboard");
            console.log(`Admin ${socket.user.sub} joined dashboard room`);
        }
    });

    socket.on("join_admin_analytics", () => {
        socket.join("admin:analytics");
        console.log(`Admin ${socket.user.sub} joined analytics room`);
    });

    socket.on("leave_conversation", (conversationId) => {
        socket.leave(conversationId);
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
                    senderId: socket.user.sub
                },
                include: {
                    sender: {
                        select: { id: true, name: true, avatar: true, handle: true }
                    }
                }
            });

            io.to(conversationId).emit("new_message", message);
            console.log(`Message sent in ${conversationId}: ${message.id}`);

        } catch (e) {
            console.error("Error sending message:", e);
            socket.emit("error", { message: "Failed to send message" });
        }
    });

    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.user?.sub || 'Guest');
    });
});

const PORT = 3013;
httpServer.listen(PORT, () => {
    console.log(`Socket server running on port ${PORT}`);
});
