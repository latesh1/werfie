import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

export async function GET(req: NextRequest) {
    try {
        const spaces = await prisma.audioSpace.findMany({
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

        console.log(`[API] Found ${spaces.length} spaces in DB`);
        return apiSuccess(mappedSpaces, 'Spaces fetched successfully');
    } catch (error: any) {
        console.error('Fetch Spaces Error:', error);
        return apiError('Failed to fetch spaces', 500);
    }
}
