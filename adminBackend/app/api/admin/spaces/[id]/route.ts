import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

// Hard delete a space (permanently remove from DB)
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        
        // Find the space first
        const space = await prisma.audioSpace.findUnique({
            where: { id }
        });

        if (!space) {
            return apiError('Space not found', 404);
        }

        // 1. Attempt to call spaces-service to end room in LiveKit properly if it's still active
        if (space.status === 'active' || space.status === 'scheduled') {
            try {
                // Just attempt to end it, ignore errors if already ended
                await fetch(`http://localhost:3015/api/spaces/${id}`, {
                    method: 'DELETE',
                    headers: {
                        'authorization': req.headers.get('authorization') || ''
                    }
                });
            } catch (e) {
                console.warn('Failed to contact spaces-service for cleanup during delete');
            }
        }

        // 2. Hard delete from DB
        // (Prisma relation cleanup)
        await prisma.spaceParticipant.deleteMany({ where: { spaceId: id } });
        await prisma.spaceHandRaise.deleteMany({ where: { spaceId: id } });
        await prisma.audioSpace.delete({
            where: { id }
        });

        return apiSuccess({ id }, 'Space permanently deleted successfully');
    } catch (error: any) {
        console.error('Hard Delete Space Error:', error);
        return apiError('Failed to delete space permanently', 500);
    }
}

// Fetch single space details
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const space = await prisma.audioSpace.findUnique({
            where: { id },
            include: {
                User: { include: { profile: true } },
                _count: { select: { SpaceParticipant: true } }
            }
        });

        if (!space) return apiError('Space not found', 404);

        return apiSuccess({
            ...space,
            host: (space as any).User,
            participantCount: (space as any)._count?.SpaceParticipant || 0
        }, 'Space fetched successfully');
    } catch (error) {
        return apiError('Failed to fetch space', 500);
    }
}
