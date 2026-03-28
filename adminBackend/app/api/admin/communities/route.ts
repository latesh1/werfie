import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

// GET /api/admin/communities — list all communities with member counts
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '50');
        const skip = (page - 1) * limit;
        const search = searchParams.get('search') || '';

        const whereClause: any = {};
        if (search) {
            whereClause.name = { contains: search, mode: 'insensitive' };
        }

        const [communities, total] = await Promise.all([
            prisma.community.findMany({
                where: whereClause,
                skip,
                take: limit,
                select: {
                    id: true,
                    name: true,
                    description: true,
                    avatar: true,
                    membersCount: true,
                    createdAt: true,
                    _count: {
                        select: { members: true }
                    }
                },
                orderBy: { createdAt: 'desc' }
            }),
            prisma.community.count({ where: whereClause })
        ]);

        return apiSuccess({
            communities,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        }, 'Communities fetched successfully');
    } catch (error: any) {
        console.error('Fetch Communities Error:', error);
        return apiError('Failed to fetch communities', 500);
    }
}

// POST /api/admin/communities — create a new community
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { name, description, avatar } = body;

        if (!name || !name.trim()) {
            return apiError('Community name is required', 400);
        }
        if (!description || !description.trim()) {
            return apiError('Community description is required', 400);
        }

        const community = await prisma.community.create({
            data: {
                name: name.trim(),
                description: description.trim(),
                avatar: avatar?.trim() || null,
                membersCount: '0'
            }
        });

        return apiSuccess({ community }, 'Community created successfully');
    } catch (error: any) {
        console.error('Create Community Error:', error);
        return apiError('Failed to create community', 500);
    }
}
