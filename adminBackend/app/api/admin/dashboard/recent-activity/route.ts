import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';
import { NextRequest } from 'next/server';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const take = Math.min(parseInt(searchParams.get('take') || '5'), 50);

        let recentActivity = await prisma.auditLog.findMany({
            take,
            orderBy: { createdAt: 'desc' }
        });

        if (recentActivity.length === 0) {
            // Fallback: Populate with latest new users to keep UI dynamic
            const recentUsers = await prisma.user.findMany({
                take,
                orderBy: { createdAt: 'desc' },
                include: { profile: true }
            });
            return apiSuccess(recentUsers.map(user => ({
                id: user.id,
                user: user.profile?.name || user.email || 'A user',
                action: 'registered a new account',
                time: formatTimeAgo(user.createdAt),
                color: 'green',
                type: 'user'
            })), 'Recent activity fetched successfully');
        }

        // Map AuditLog to UI format
        const activities = await Promise.all(recentActivity.map(async (log) => {
            const admin = await prisma.user.findUnique({
                where: { id: log.adminId },
                include: { profile: true }
            });

            return {
                id: log.id,
                user: admin?.profile?.name || admin?.email || 'System',
                action: log.action.toLowerCase().replace(/_/g, ' '),
                time: formatTimeAgo(log.createdAt),
                color: getActionColor(log.action),
                type: admin ? 'user' : 'system'
            };
        }));

        return apiSuccess(activities, 'Recent activity fetched successfully');
    } catch (error: any) {
        console.error('Recent Activity API Error:', error);
        return apiError('Internal Server Error', 500);
    }
}

function formatTimeAgo(date: Date) {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);

    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + "y ago";

    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + "mo ago";

    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + "d ago";

    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + "h ago";

    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + "m ago";

    return Math.floor(seconds) + "s ago";
}

function getActionColor(action: string) {
    if (action.includes('BANNED') || action.includes('DELETE') || action.includes('REVOKE')) return 'red';
    if (action.includes('VERIFY') || action.includes('APPROVE') || action.includes('CREATE')) return 'green';
    if (action.includes('UPDATE') || action.includes('REVIEW')) return 'purple';
    if (action.includes('FLAG') || action.includes('WARN')) return 'yellow';
    return 'blue';
}
