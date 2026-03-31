import { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);

        // Pagination
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '10');
        const skip = (page - 1) * limit;

        // Filters
        const search = (searchParams.get('search') || '').trim();
        const status = searchParams.get('status');
        const role = searchParams.get('role');
        const hasSearch = !!search;
        const like = `%${search}%`;

        // Build query
        const whereClause: any = {};

        if (search) {
            whereClause.OR = [
                { email: { contains: search, mode: 'insensitive' } },
                { profile: { name: { contains: search, mode: 'insensitive' } } },
                { profile: { handle: { contains: search, mode: 'insensitive' } } }
            ];
        }

        if (status) {
            whereClause.status = status;
        }

        if (role) {
            whereClause.role = role;
        }

        // Execute query - Raw SQL UNION for all users
        let users: any[] = [];
        let totalUsers = 0;

        try {
            // Always include WHERE clauses to keep both modern + legacy filtering consistent.
            // We use TRUE branches instead of conditionally omitting WHERE, to avoid SQL syntax issues.
            const modWhere = Prisma.sql`
                WHERE
                    (${hasSearch
                        ? Prisma.sql`(u.email ILIKE ${like} OR p.name ILIKE ${like} OR p.handle ILIKE ${like})`
                        : Prisma.sql`TRUE`
                    })
                    AND (${status ? Prisma.sql`u.status = ${status}` : Prisma.sql`TRUE`})
                    AND (${role ? Prisma.sql`u.role = ${role}` : Prisma.sql`TRUE`})
            `;

            const legWhere = Prisma.sql`
                WHERE
                    (${hasSearch
                        ? Prisma.sql`(email ILIKE ${like} OR firstname ILIKE ${like} OR lastname ILIKE ${like} OR username ILIKE ${like})`
                        : Prisma.sql`TRUE`
                    })
                    AND (${status
                        ? Prisma.sql`(CASE WHEN deleted_at IS NOT NULL THEN 'DELETED' WHEN is_block THEN 'SUSPENDED' ELSE 'ACTIVE' END) = ${status}`
                        : Prisma.sql`TRUE`
                    })
                    AND (${role ? Prisma.sql`${role} = 'USER'` : Prisma.sql`TRUE`})
            `;

            // Count total first
            const countResult = await prisma.$queryRaw`
                SELECT (
                    (
                        SELECT COUNT(*)::int
                        FROM "User" u
                        LEFT JOIN "Profile" p ON u.id = p."userId"
                        ${modWhere}
                    ) + 
                    (
                        SELECT COUNT(*)::int
                        FROM legacy.users
                        ${legWhere}
                    )
                ) as total
            ` as any[];
            totalUsers = countResult[0]?.total || 0;

            // Fetch paginated data
            // We use a UNION ALL and select specific fields to match the interface
            users = await prisma.$queryRaw`
                WITH ALL_USERS AS (
                    SELECT 
                        u.id::text as id, 
                        u.email, 
                        u.role, 
                        u.status, 
                        u."createdAt" as "createdAt",
                        COALESCE(p."verified", false) as "isVerified",
                        JSON_BUILD_OBJECT('name', p.name, 'handle', p.handle, 'avatar', p.avatar) as profile
                    FROM "User" u
                    LEFT JOIN "Profile" p ON u.id = p."userId"
                    ${modWhere}
                    
                    UNION ALL
                    
                    SELECT 
                        id::text as id, 
                        email, 
                        'USER' as role, 
                        (CASE WHEN deleted_at IS NOT NULL THEN 'DELETED' WHEN is_block THEN 'SUSPENDED' ELSE 'ACTIVE' END) as status, 
                        created_at as "createdAt",
                        FALSE as "isVerified",
                        JSON_BUILD_OBJECT(
                            'name', COALESCE(firstname || ' ' || lastname, username),
                            'handle', username,
                            'avatar', profile_image
                        ) as profile
                    FROM legacy.users
                    ${legWhere}
                )
                SELECT * FROM ALL_USERS
                ORDER BY "createdAt" DESC, id DESC
                LIMIT ${limit} OFFSET ${skip}
            ` as any[];

            // Post-process: ensure profiles ARE objects (queryRaw might return them as strings or objects depending on DB driver)
            users = users.map(u => ({
                ...u,
                profile: typeof u.profile === 'string' ? JSON.parse(u.profile) : u.profile
            }));

        } catch (e) {
            console.error("Error fetching combined users:", e);
            // Fallback to modern users if legacy query fails
            const [modernUsers, modernTotal] = await Promise.all([
                prisma.user.findMany({
                    where: whereClause,
                    skip,
                    take: limit,
                    include: { profile: true },
                    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }]
                }),
                prisma.user.count({ where: whereClause })
            ]);
            users = modernUsers.map(u => ({
                ...u,
                isVerified: u.profile?.verified ?? false
            }));
            totalUsers = modernTotal;
        }

        const totalPages = Math.ceil(totalUsers / (limit || 10));

        return apiSuccess({
            users,
            pagination: {
                totalUsers,
                currentPage: page,
                totalPages,
                limit
            }
        }, 'Users fetched successfully');

    } catch (error: any) {
        console.error('Fetch Users Error:', error);
        return apiError('Failed to fetch users', 500);
    }
}
