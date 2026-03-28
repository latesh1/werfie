import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

/**
 * @swagger
 * /api/leaders/{id}:
 *   get:
 *     summary: Get leader
 *     tags: [World Leaders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: OK
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const leader = await prisma.worldLeader.findUnique({
            where: { id },
            include: { institution: true }
        });

        if (!leader) {
            return apiError('World leader not found', 404);
        }

        return apiSuccess(leader, 'World leader fetched successfully');
    } catch (error) {
        console.error('Error fetching world leader:', error);
        return apiError('Failed to fetch world leader', 500);
    }
}

/**
 * @swagger
 * /api/leaders/{id}:
 *   put:
 *     summary: Update leader
 *     tags: [World Leaders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: OK
 */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const body = await req.json();

        const leader = await prisma.worldLeader.update({
            where: { id },
            data: body
        });

        return apiSuccess(leader, 'World leader updated successfully');
    } catch (error: any) {
        if (error.code === 'P2025') {
            return apiError('World leader not found', 404);
        }
        console.error('Error updating world leader:', error);
        return apiError('Failed to update world leader', 500);
    }
}

/**
 * @swagger
 * /api/leaders/{id}:
 *   delete:
 *     summary: Delete leader
 *     tags: [World Leaders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: OK
 */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        await prisma.worldLeader.delete({
            where: { id }
        });

        return apiSuccess(null, 'World leader deleted successfully');
    } catch (error: any) {
        if (error.code === 'P2025') {
            return apiError('World leader not found', 404);
        }
        console.error('Error deleting world leader:', error);
        return apiError('Failed to delete world leader', 500);
    }
}
