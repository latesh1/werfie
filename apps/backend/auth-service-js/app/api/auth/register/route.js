import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateAccessToken, generateRefreshToken } from '@/lib/jwt'
import { apiSuccess, apiError } from '@/lib/api-response'
import bcrypt from 'bcrypt'
import { z } from 'zod'

const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8),
    name: z.string().min(1),
    handle: z.string().min(3).regex(/^[a-zA-Z0-9_]+$/),
    preferredLanguage: z.string().optional()
})

export async function POST(request) {
    try {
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

        // Real-time broadcast to Admin Dashboard (non-blocking)
        try {
            fetch('http://127.0.0.1:3013/api/internal/emit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    event: 'admin_dashboard_update',
                    data: { type: 'USER_REGISTERED', user: { id: user.id, name, email, handle, time: new Date().toISOString() } },
                    room: 'admin:dashboard'
                })
            }).catch(emitError => console.error('Failed to emit registration to dashboard:', emitError.message));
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
