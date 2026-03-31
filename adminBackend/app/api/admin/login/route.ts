import { NextRequest } from 'next/server';
import { SignJWT } from 'jose';
import { apiSuccess, apiError } from '@/lib/api-response';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcrypt';

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key_here_secure_it';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { email, password } = body;

        if (!email || !password) return apiError('Email and password are required', 400);

        // Dev-only backdoor credentials (kept for local testing + demo)
        if (process.env.NODE_ENV !== 'production' && email === 'admin@example.com' && password === 'admin') {
            const secret = new TextEncoder().encode(JWT_SECRET);
            const token = await new SignJWT({
                userId: 'dev-admin',
                email,
                role: 'SUPER_ADMIN'
            })
                .setProtectedHeader({ alg: 'HS256' })
                .setIssuedAt()
                .setExpirationTime('24h')
                .sign(secret);

            return apiSuccess({
                user: {
                    id: 'dev-admin',
                    email,
                    name: 'Dev Admin',
                    role: 'SUPER_ADMIN',
                    avatar: 'https://github.com/shadcn.png'
                },
                token
            }, 'Login successful');
        }

        const user = await prisma.user.findUnique({
            where: { email },
            include: { profile: true }
        });
        if (!user) return apiError('Invalid credentials', 401);

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return apiError('Invalid credentials', 401);

        // Require an admin-like role for admin panel access
        const role = (user.role || '').toUpperCase();
        if (!['ADMIN', 'SUPER_ADMIN', 'MODERATOR'].includes(role)) {
            return apiError('Not authorized for admin panel', 403);
        }

        const secret = new TextEncoder().encode(JWT_SECRET);
        const token = await new SignJWT({
            userId: user.id,
            email: user.email,
            role
        })
            .setProtectedHeader({ alg: 'HS256' })
            .setIssuedAt()
            .setExpirationTime('24h')
            .sign(secret);

        return apiSuccess({
            user: {
                id: user.id,
                email: user.email,
                name: user.profile?.name || user.email,
                role,
                avatar: user.profile?.avatar || 'https://github.com/shadcn.png'
            },
            token
        }, 'Login successful');
    } catch (error) {
        console.error('Login Error:', error);
        return apiError('Login failed', 500);
    }
}
