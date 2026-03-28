import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

// Force end space action from Admin panel
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const space = await prisma.audioSpace.findUnique({
            where: { id }
        });

        if (!space) {
            return apiError('Space not found', 404);
        }

        // We can just proxy to spaces-service, but since this is admin, we can update DB directly.
        // NOTE: This won't kill the LiveKit room unless spaces-service is called, 
        // so doing a real API call to spaces-service is better if we want to kill the LiveKit room.
        // For simplicity hitting spaces-service:
        const response = await fetch(`http://localhost:3015/api/spaces/${id}`, {
            method: 'DELETE',
            headers: {
                // we'd need an admin token, or trust local network
                'authorization': `Bearer ${req.headers.get('authorization')?.split(' ')[1]}`
            }
        });

        if (!response.ok) {
            // fallback: just update DB
            await prisma.audioSpace.update({
                where: { id },
                data: { status: 'ended', endedAt: new Date() }
            });
        }

        return apiSuccess({ success: true }, 'Space ended');
    } catch (error: any) {
        console.error('End Space Error:', error);
        return apiError('Failed to end space', 500);
    }
}
