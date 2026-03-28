import { prisma } from '@/lib/prisma';
import { createClient } from 'redis';
import { NextRequest } from 'next/server';

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

export async function GET(req: NextRequest) {
    let redisClient = null;
    try {
        const range = req.nextUrl.searchParams.get('range') || '7d';
        const cacheKey = `analytics:advanced:${range}`;
        
        try {
            redisClient = createClient({ url: REDIS_URL });
            await redisClient.connect();
            const cachedBody = await redisClient.get(cacheKey);
            if (cachedBody) {
                return Response.json(JSON.parse(cachedBody));
            }
        } catch (e) {
            console.warn('Redis connection failed for advanced analytics, falling back to database');
            redisClient = null;
        }

        const start = new Date();
        if (range === '24h') start.setHours(start.getHours() - 24);
        else if (range === '30d') start.setDate(start.getDate() - 30);
        else start.setDate(start.getDate() - 7);

        const timeTrunc = range === '24h' ? 'hour' : 'day';

        // Accelerated Raw Query grouping by bucket
        const data = await prisma.$queryRawUnsafe(`
            SELECT DATE_TRUNC($1, "createdAt") as time_bucket, type, COUNT(*)::int as count 
            FROM "AnalyticsEvent" 
            WHERE "createdAt" >= $2 
            GROUP BY time_bucket, type
            ORDER BY time_bucket ASC
        `, timeTrunc, start);

        const responsePayload = { success: true, data };

        if (redisClient) {
            await redisClient.set(cacheKey, JSON.stringify(responsePayload), { EX: 60 });
        }

        return Response.json(responsePayload);
    } catch (error: any) {
        console.error('[Analytics] Advanced route error:', error);
        return Response.json({ success: false, error: 'Failed to compute advanced analytics pipeline' }, { status: 500 });
    } finally {
        if (redisClient) await redisClient.disconnect();
    }
}
