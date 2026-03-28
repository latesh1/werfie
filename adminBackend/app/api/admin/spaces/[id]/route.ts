import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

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

        // Attempt to call spaces-service to end room in LiveKit properly
        try {
            await fetch(`http://localhost:3015/api/spaces/${id}`, {
                method: 'DELETE',
                headers: {
                    'authorization': req.headers.get('authorization') || ''
                }
            });
        } catch (e) {
            console.error('Failed to contact spaces-service:', e);
            // Continue to DB update as fallback
        }

        // Update database status
        await prisma.audioSpace.update({
            where: { id },
            data: { 
                status: 'ended',
                endedAt: new Date()
            }
        });

        return apiSuccess({ id }, 'Space ended successfully');
    } catch (error: any) {
        console.error('End Space Error:', error);
        return apiError('Failed to end space', 500);
    }
}
