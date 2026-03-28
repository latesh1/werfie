import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

/**
 * @swagger
 * /api/leaders:
 *   get:
 *     summary: List world leaders
 *     tags: [World Leaders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: OK
 */
export async function GET(req: NextRequest) {
    try {
        const leaders = await prisma.worldLeader.findMany({
            orderBy: { priorityRank: 'desc' },
            include: {
                institution: true
            }
        });
        return apiSuccess(leaders, 'World leaders fetched successfully');
    } catch (error) {
        console.error('Error fetching world leaders:', error);
        return apiError('Failed to fetch world leaders', 500);
    }
}

/**
 * @swagger
 * /api/leaders:
 *   post:
 *     summary: Create world leader
 *     tags: [World Leaders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               institutionId:
 *                 type: string
 *               leaderName:
 *                 type: string
 *               title:
 *                 type: string
 *               country:
 *                 type: string
 *               region:
 *                 type: string
 *               priorityRank:
 *                 type: number
 *               autoPushEnabled:
 *                 type: boolean
 *               verifiedStatus:
 *                 type: boolean
 *               profileImage:
 *                 type: string
 *     responses:
 *       201:
 *         description: Created
 */
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        
        // Ensure institution exists
        if (body.institutionId) {
            const institution = await prisma.institutionalProfile.findUnique({
                where: { id: body.institutionId }
            });
            if (!institution) {
                return apiError('Institution not found', 404);
            }
        }

        const newLeader = await prisma.worldLeader.create({
            data: {
                institutionId: body.institutionId,
                leaderName: body.leaderName,
                title: body.title,
                profileImage: body.profileImage || null,
                region: body.region || null,
                country: body.country,
                priorityRank: body.priorityRank || 0,
                autoPushEnabled: body.autoPushEnabled || false,
                verifiedStatus: body.verifiedStatus !== undefined ? body.verifiedStatus : true
            }
        });

        return apiSuccess(newLeader, 'World leader created successfully');
    } catch (error) {
        console.error('Error creating world leader:', error);
        return apiError('Failed to create world leader', 500);
    }
}
