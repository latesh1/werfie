import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';
import { createClient } from 'redis';

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

export async function GET() {
    let redisClient = null;
    try {
        try {
            redisClient = createClient({ url: REDIS_URL });
            await redisClient.connect();
            const cachedBody = await redisClient.get('stats:chart_data');
            if (cachedBody) {
                return apiSuccess(JSON.parse(cachedBody), 'Chart data fetched from cache');
            }
        } catch (e) {
            console.warn('Redis connection failed for chart-data, falling back to database');
            redisClient = null;
        }

        const now = new Date();
        const last7Days = Array.from({ length: 7 }, (_, i) => {
            const d = new Date(now);
            d.setDate(d.getDate() - (6 - i));
            d.setHours(0, 0, 0, 0);
            return d;
        });

        // 1. User Growth Data (Cumulative Real Fetch)
        const userGrowthByDay = await Promise.all(last7Days.map(async (day, index) => {
            const nextDay = new Date(day.getTime() + 24 * 60 * 60 * 1000);
            
            const countResult = await prisma.$queryRaw`
                SELECT (
                    (SELECT COUNT(*)::int FROM legacy.users WHERE created_at < ${nextDay}) + 
                    (SELECT COUNT(*)::int FROM "User" WHERE "createdAt" < ${nextDay})
                ) as total
            ` as any[];
            const realCount = countResult[0]?.total || 0;

            const realActive = await prisma.user.count({
                where: { lastActiveAt: { gte: day, lt: nextDay } }
            });

            return {
                name: day.toLocaleDateString('en-US', { weekday: 'short' }),
                users: realCount,
                active: realActive
            };
        }));

        // 2. Revenue Data (Sum per day)
        const revenueByDay = await Promise.all(last7Days.map(async (day) => {
            const sum = await prisma.transaction.aggregate({
                where: {
                    status: 'completed',
                    createdAt: { gte: day, lt: new Date(day.getTime() + 24 * 60 * 60 * 1000) }
                },
                _sum: { amount: true }
            });
            return {
                name: day.toLocaleDateString('en-US', { weekday: 'short' }),
                revenue: Number(sum._sum.amount || 0)
            };
        }));

        const responsePayload = {
            userGrowth: userGrowthByDay,
            revenue: revenueByDay
        };

        if (redisClient) {
            await redisClient.set('stats:chart_data', JSON.stringify(responsePayload), { EX: 3600 });
        }

        return apiSuccess(responsePayload, 'Chart data fetched successfully');
    } catch (error: any) {
        console.error('Chart Data API Error:', error);
        return apiError('Internal Server Error', 500);
    } finally {
        if (redisClient) await redisClient.disconnect();
    }
}
