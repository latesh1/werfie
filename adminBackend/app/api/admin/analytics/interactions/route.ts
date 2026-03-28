import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';

/**
 * GET /api/admin/analytics/interactions
 * Returns last 7 days of likes, retweets, and reply counts grouped by day
 */
export async function GET(req: NextRequest) {
    try {
        const days = 7;
        const results = [];

        for (let i = days - 1; i >= 0; i--) {
            const start = new Date();
            start.setDate(start.getDate() - i);
            start.setHours(0, 0, 0, 0);

            const end = new Date(start);
            end.setHours(23, 59, 59, 999);

            const dayLabel = start.toLocaleDateString('en-US', { weekday: 'short' });

            const [likes, retweets, replies] = await Promise.all([
                prisma.like.count({ where: { createdAt: { gte: start, lte: end } } }),
                prisma.retweet.count({ where: { createdAt: { gte: start, lte: end } } }),
                prisma.post.count({
                    where: {
                        replyToId: { not: null },
                        createdAt: { gte: start, lte: end }
                    }
                })
            ]);

            results.push({ name: dayLabel, likes, retweets, replies });
        }

        // Also return current totals for stat cards
        const [totalLikes, totalRetweets, totalReplies] = await Promise.all([
            prisma.like.count(),
            prisma.retweet.count(),
            prisma.post.count({ where: { replyToId: { not: null } } })
        ]);

        return Response.json({
            success: true,
            data: {
                chart: results,
                totals: { likes: totalLikes, retweets: totalRetweets, replies: totalReplies }
            }
        });
    } catch (error: any) {
        console.error('[Analytics] Interactions error:', error);
        return Response.json({ success: false, error: error.message }, { status: 500 });
    }
}
