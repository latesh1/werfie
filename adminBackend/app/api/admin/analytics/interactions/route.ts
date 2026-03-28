import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';
import { createClient } from 'redis';

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

/**
 * GET /api/admin/analytics/interactions
 * Optimized: 3 batched queries + Redis caching (1m TTL)
 */
export async function GET(req: NextRequest) {
    let redisClient = null;
    try {
        try {
            redisClient = createClient({ url: REDIS_URL });
            await redisClient.connect();
            const cachedBody = await redisClient.get('analytics:interactions_7d');
            if (cachedBody) {
                return Response.json(JSON.parse(cachedBody));
            }
        } catch (e) {
            console.warn('Redis connection failed for analytics interactions, falling back to database');
            redisClient = null;
        }

        const days = 7;
        const startOfRange = new Date();
        startOfRange.setDate(startOfRange.getDate() - (days - 1));
        startOfRange.setHours(0, 0, 0, 0);

        // 1. Execute exactly 3 grouped native queries instead of 21 sequential ORM counts
        const [likesByDay, retweetsByDay, repliesByDay] = await Promise.all([
            prisma.$queryRaw`SELECT DATE_TRUNC('day', "createdAt") as day, COUNT(*)::int as count FROM "Like" WHERE "createdAt" >= ${startOfRange} GROUP BY day`,
            prisma.$queryRaw`SELECT DATE_TRUNC('day', "createdAt") as day, COUNT(*)::int as count FROM "Retweet" WHERE "createdAt" >= ${startOfRange} GROUP BY day`,
            prisma.$queryRaw`SELECT DATE_TRUNC('day', "createdAt") as day, COUNT(*)::int as count FROM "Post" WHERE "replyToId" IS NOT NULL AND "createdAt" >= ${startOfRange} GROUP BY day`
        ]);

        // Helper to map DB grouping to strict 7-day array
        const mapToDays = (dbResult: any[]) => {
            const map = new Map(dbResult.map(row => [new Date(row.day).toDateString(), row.count]));
            const arr = [];
            for (let i = days - 1; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                arr.push(map.get(d.toDateString()) || 0);
            }
            return arr;
        };

        const likesArr = mapToDays(likesByDay as any[]);
        const retweetsArr = mapToDays(retweetsByDay as any[]);
        const repliesArr = mapToDays(repliesByDay as any[]);

        const results = [];
        for (let i = days - 1, j = 0; i >= 0; i--, j++) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            results.push({
                name: d.toLocaleDateString('en-US', { weekday: 'short' }),
                likes: likesArr[j],
                retweets: retweetsArr[j],
                replies: repliesArr[j]
            });
        }

        // Absolute totals
        const [totalLikes, totalRetweets, totalReplies] = await Promise.all([
            prisma.like.count(),
            prisma.retweet.count(),
            prisma.post.count({ where: { replyToId: { not: null } } })
        ]);

        const responsePayload = {
            success: true,
            data: {
                chart: results,
                totals: { likes: totalLikes, retweets: totalRetweets, replies: totalReplies }
            }
        };

        if (redisClient) {
            await redisClient.set('analytics:interactions_7d', JSON.stringify(responsePayload), { EX: 60 });
        }

        return Response.json(responsePayload);
    } catch (error: any) {
        console.error('[Analytics] Interactions error:', error);
        return Response.json({ success: false, error: error.message }, { status: 500 });
    }
}
