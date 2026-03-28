import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateAccessToken, generateRefreshToken } from '@/lib/jwt'
import { apiSuccess, apiError } from '@/lib/api-response'
import bcrypt from 'bcrypt'
import { z } from 'zod'
import { createClient } from 'redis'

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8),
    name: z.string().min(1),
    handle: z.string().min(3).regex(/^[a-zA-Z0-9_]+$/),
    preferredLanguage: z.string().optional()
})

export async function POST(request) {
    let redisClient = null;
    try {
        // Init Redis for real-time tracking (Shared State Bus)
        try {
            redisClient = createClient({ url: REDIS_URL });
            await redisClient.connect();
        } catch (e) {
            console.warn("Redis not available for registration counter");
        }

        let body
        try {
            body = await request.json()
        } catch {
            return apiError('Invalid JSON body', 400, null)
        }
        if (!body || typeof body !== 'object') {
            return apiError('Request body required', 400, null)
        }
        if (body.handle && typeof body.handle === 'string') {
            body.handle = body.handle.replace(/^@+/, '')
        }
        const { email, password, name, handle, preferredLanguage } = registerSchema.parse(body)

        // Check if email or handle already exists
        const [existingEmail, existingHandle] = await Promise.all([
            prisma.user.findUnique({ where: { email } }),
            prisma.profile.findUnique({ where: { handle } })
        ])

        if (existingEmail) {
            return apiError('Email already exists', 400, null)
        }

        if (existingHandle) {
            return apiError('Handle already taken', 400, null)
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10)

        // Create user with profile
        const user = await prisma.user.create({
            data: {
                email,
                passwordHash,
                preferredLanguage: preferredLanguage || 'en',
                profile: {
                    create: {
                        name,
                        handle
                    }
                }
            },
            include: {
                profile: true
            }
        })

        // 1. Transactional Consistent Counter (Redis)
        if (redisClient) {
            try {
                await redisClient.incr('stats:total_users');
            } catch (e) {
                console.error("Failed to increment redis counter", e.message);
            }
        }

        // Generate tokens
        const accessToken = await generateAccessToken(user.id, user.email)
        const refreshToken = await generateRefreshToken(user.id, user.email)

        // Store refresh token
        const expiresAt = new Date()
        expiresAt.setDate(expiresAt.getDate() + 7) // 7 days

        await prisma.refreshToken.create({
            data: {
                userId: user.id,
                token: refreshToken,
                expiresAt
            }
        })

        // Publish user.registered event with name and handle
        console.log('Event: user.registered', { userId: user.id, email, name, handle })

        // 2. Real-time broadcast (via Shared State Bus / Redis)
        try {
            const eventPayload = {
                type: 'USER_REGISTERED',
                user: { id: user.id, name, email, handle, time: new Date().toISOString() }
            };

            if (redisClient) {
                // Publish to shared channel for all instances
                await redisClient.publish('dashboard_events', JSON.stringify({
                    type: 'admin_dashboard_update',
                    payload: eventPayload,
                    propagateTo: ['admin']
                }));
            } else {
                // Fallback to local socket emit if Redis isn't there
                fetch('http://127.0.0.1:3013/api/internal/emit', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        event: 'admin_dashboard_update',
                        data: eventPayload,
                        propagateTo: ['admin']
                    })
                }).catch(() => {});
            }
        } catch (err) {
            console.error('Emit processing error', err);
        }

        return apiSuccess({
            accessToken,
            refreshToken,
            user: {
                id: user.id,
                email: user.email
            }
        }, 'Registration successful', 201)

    } catch (error) {
        if (error instanceof z.ZodError) {
            return apiError('Validation error', 400, { details: error.issues })
        }

        console.error('Registration error:', error)
        if (error.stack) console.error(error.stack)
        return apiError('Internal server error', 500, { details: error.message })
    }
}
