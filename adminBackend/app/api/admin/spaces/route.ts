import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const status = searchParams.get('status');

        const where: any = {};
        if (status && status !== 'all') {
            where.status = status;
        }

        const spaces = await prisma.audioSpace.findMany({
            where,
            include: {
                User: {
                    include: { profile: true }
                },
                _count: {
                    select: { SpaceParticipant: true }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        // Map back to names expected by frontend
        const mappedSpaces = spaces.map(space => ({
            ...space,
            host: (space as any).User,
            participantCount: (space as any)._count?.SpaceParticipant || 0
        }));

        return apiSuccess(mappedSpaces, 'Spaces fetched successfully');
    } catch (error: any) {
        console.error('Fetch Spaces Error:', error);
        return apiError('Failed to fetch spaces', 500);
    }
}

// POST: For administrators to schedule/start a space
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { title, description, scheduledAt, hostId } = body;

        if (!title) {
            return apiError('Title is required', 400);
        }

        let resolvedHost = null;
        const identifier = hostId || 'admin'; // Default fallback

        // --- Sophisticated Host Resolution ---
        // 1. Try to find user by ID first (UUID) - Only if hostId is a UUID
        if (identifier && identifier.length > 20) {
            try {
                resolvedHost = await prisma.user.findUnique({
                    where: { id: identifier }
                });
            } catch (e) {}
        }

        // 2. Exact email match
        if (!resolvedHost) {
            resolvedHost = await prisma.user.findUnique({
                where: { email: identifier }
            });
        }

        // 3. Profile handle match (exact)
        if (!resolvedHost) {
             const cleanHandle = identifier.startsWith('@') ? identifier.substring(1) : identifier;
             const profile = await prisma.profile.findUnique({
                where: { handle: cleanHandle },
                include: { user: true }
             });
             if (profile) resolvedHost = profile.user;
        }

        // 4. Fuzzy/Partial match (Case-insensitive) - The "Smart" part
        if (!resolvedHost) {
            resolvedHost = await prisma.user.findFirst({
                where: {
                    OR: [
                        { email: { contains: identifier, mode: 'insensitive' } },
                        { profile: { handle: { contains: identifier, mode: 'insensitive' } } },
                        { profile: { name: { contains: identifier, mode: 'insensitive' } } }
                    ]
                }
            });
        }
        
        // 5. Ultimate Fallback (Return any ADMIN or any User if still nothing)
        if (!resolvedHost) {
            resolvedHost = await prisma.user.findFirst({
                where: { role: 'ADMIN' }
            }) || await prisma.user.findFirst();
        }

        if (!resolvedHost) {
             console.error(`[API] Could not find ANY valid host user in the system.`);
             return apiError(`Host not found. The system has no available users to assign as host.`, 404);
        }

        const space = await prisma.audioSpace.create({
            data: {
                id: crypto.randomUUID(),
                title,
                description: description || '',
                hostId: resolvedHost.id,
                status: scheduledAt ? 'scheduled' : 'active',
                scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
                livekitRoomName: crypto.randomUUID(),
                updatedAt: new Date()
            }
        });

        console.log(`[API] Successfully ${scheduledAt ? 'scheduled' : 'started'} space: ${title} for resolved host ${resolvedHost.email}`);
        return apiSuccess(space, 'Space created successfully');
    } catch (error: any) {
        console.error('Schedule Space Error:', error);
        return apiError('Failed to schedule space: ' + (error.message || 'Internal Error'), 500);
    }
}
