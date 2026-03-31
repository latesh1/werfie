import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

export async function GET(req: NextRequest) {
    try {
        const type = req.nextUrl.searchParams.get('type');
        
        let whereClause = {};
        if (type) {
            whereClause = { targetType: type };
        }

        const reports = await prisma.report.findMany({
            where: whereClause,
            include: {
                reporter: {
                    include: {
                        profile: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        const mappedReports = await Promise.all(reports.map(async (report) => {
            let monitoredContent = 'Content not available';
            let targetUserId = null;

            // Resolve actual reported content dynamically for Admin inspection
            if (report.targetType === 'post') {
                const targetPost = await prisma.post.findUnique({ where: { id: report.targetId } });
                monitoredContent = targetPost?.content || 'Post deleted or invisible.';
                targetUserId = targetPost?.userId || null;
            } else if (report.targetType === 'user') {
                const targetUser = await prisma.user.findUnique({ 
                    where: { id: report.targetId },
                    include: { profile: true } 
                });
                monitoredContent = targetUser ? `@${targetUser.profile?.handle || targetUser.email}` : 'User deleted';
                targetUserId = targetUser?.id || null;
            }

            return {
                id: report.id,
                type: report.type || report.reason || 'Abuse',
                targetId: report.targetId,
                targetUserId,
                targetType: report.targetType,
                monitoredContent, // Injected for Admin inspection
                reporter: `@${report.reporter?.profile?.handle || report.reporter.id.slice(0, 8)}`,
                status: report.status,
                time: report.createdAt.toISOString(),
                reason: report.reason
            };
        }));

        return apiSuccess({ data: mappedReports }, 'Reports fetched successfully');

    } catch (error: any) {
        console.error('Fetch Reports Error:', error);
        return apiError('Failed to fetch reports', 500);
    }
}
