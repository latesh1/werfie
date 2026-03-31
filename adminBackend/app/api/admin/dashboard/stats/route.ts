import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';
import { createClient } from 'redis';
import { NextResponse } from 'next/server';

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

export async function GET() {
    let redisClient = null;
    try {
        const now = new Date();
        const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());

        // Attempt to connect to Redis
        try {
            redisClient = createClient({ url: REDIS_URL });
            await redisClient.connect();
            // Some local Redis setups require AUTH even though connect succeeds.
            // If any command errors (e.g. NOAUTH), disable Redis and fall back to DB.
            try {
                await redisClient.ping();
            } catch (e) {
                console.warn('Redis ping failed (auth/config?), falling back to database');
                try { await redisClient.disconnect(); } catch {}
                redisClient = null;
            }
        } catch (e) {
            console.warn('Redis connection failed for dashboard stats, falling back to database');
            redisClient = null;
        }

        const safeRedisGet = async (key: string) => {
            if (!redisClient) return null;
            try {
                return await redisClient.get(key);
            } catch (e: any) {
                console.warn(`Redis get failed for ${key}, falling back to database`);
                try { await redisClient.disconnect(); } catch {}
                redisClient = null;
                return null;
            }
        };

        const safeRedisSet = async (key: string, value: string, exSeconds: number) => {
            if (!redisClient) return;
            try {
                await redisClient.set(key, value, { EX: exSeconds });
            } catch (e: any) {
                console.warn(`Redis set failed for ${key}, continuing without cache`);
                try { await redisClient.disconnect(); } catch {}
                redisClient = null;
            }
        };

        // 1. Total Users (Including legacy users)
        let displayTotalUsers;
        if (redisClient) {
            const cachedTotal = await safeRedisGet('stats:total_users_combined');
            if (cachedTotal) displayTotalUsers = parseInt(cachedTotal);
        }

        if (!displayTotalUsers) {
            try {
                // Use raw SQL to count both tables across schemas
                const result = await prisma.$queryRaw`
                    SELECT (
                        (SELECT COUNT(*)::int FROM legacy.users) + 
                        (SELECT COUNT(*)::int FROM "User")
                    ) as total
                ` as any[];
                displayTotalUsers = result[0]?.total || 0;
                
                await safeRedisSet('stats:total_users_combined', displayTotalUsers.toString(), 300);
            } catch (e) {
                console.error("Error fetching combined user count:", e);
                displayTotalUsers = await prisma.user.count(); // Fallback
            }
        }
        
        let totalUsersLastMonth;
        try {
            const lastMonthResult = await prisma.$queryRaw`
                SELECT (
                    (SELECT COUNT(*)::int FROM legacy.users WHERE created_at < ${lastMonth}) + 
                    (SELECT COUNT(*)::int FROM "User" WHERE "createdAt" < ${lastMonth})
                ) as total
            ` as any[];
            totalUsersLastMonth = lastMonthResult[0]?.total || 0;
        } catch (e) {
            totalUsersLastMonth = await prisma.user.count({
                where: { createdAt: { lt: lastMonth } }
            });
        }
        
        const usersGrowth = displayTotalUsers - totalUsersLastMonth;

        // 2. Daily Active Users (DAU)
        let displayDau;
        if (redisClient) {
            const cachedDau = await safeRedisGet('stats:dau');
            if (cachedDau) displayDau = parseInt(cachedDau);
        }

        if (!displayDau) {
            displayDau = await prisma.user.count({
                where: { lastActiveAt: { gte: twentyFourHoursAgo } }
            });
            await safeRedisSet('stats:dau', displayDau.toString(), 300);
        }
        
        const dauLastMonth = await prisma.user.count({
            where: {
                lastActiveAt: { 
                    gte: new Date(lastMonth.getTime() - 24 * 60 * 60 * 1000),
                    lt: lastMonth 
                }
            }
        });
        const dauGrowthPercent = dauLastMonth > 0 
            ? ((displayDau - dauLastMonth) / dauLastMonth * 100).toFixed(1)
            : "0.0";

        // 3. Pending Verification Requests
        const pendingVerifications = await prisma.verificationRequest?.count({
            where: { status: 'pending' }
        }) || 0;
        
        // 4. Reports Count
        const reportsCount = await prisma.report?.count({
            where: { status: 'pending' }
        }) || 0;

        // 5. Weekly Revenue (Redis cached)
        let totalRevenueSum;
        if (redisClient) {
            const cachedRev = await safeRedisGet('stats:weekly_revenue');
            if (cachedRev) totalRevenueSum = parseFloat(cachedRev);
        }

        if (totalRevenueSum === undefined) {
            try {
                const weeklyRevenue = await prisma.transaction.aggregate({
                    where: {
                        status: 'completed',
                        createdAt: { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) }
                    },
                    _sum: { amount: true }
                });
                totalRevenueSum = weeklyRevenue._sum.amount || 0;
                await safeRedisSet('stats:weekly_revenue', totalRevenueSum.toString(), 3600);
            } catch (e) {
                totalRevenueSum = 0;
            }
        }

        return apiSuccess({
                stats: {
                    totalUsers: {
                        value: displayTotalUsers.toLocaleString(),
                        trend: usersGrowth >= 0 ? 'up' : 'down',
                        trendValue: usersGrowth !== 0 ? `+${Math.abs(usersGrowth)}` : '0',
                        predicted: `+${Math.floor(usersGrowth * 1.12)}`
                    },
                    dau: {
                        value: displayDau.toLocaleString(),
                        trend: parseFloat(dauGrowthPercent) >= 0 ? 'up' : 'down',
                        trendValue: (parseFloat(dauGrowthPercent) >= 0 ? '+' : '') + dauGrowthPercent + '%',
                        predicted: "+0%"
                    },
                    verifications: {
                        value: pendingVerifications.toString(),
                        trend: 'neutral',
                        trendValue: '+0'
                    },
                    reports: {
                        value: reportsCount.toString(),
                        trend: 'neutral',
                        trendValue: '0',
                    },
                    revenue: {
                        value: `$${totalRevenueSum.toLocaleString()}`,
                        trend: 'neutral',
                        trendValue: '0%',
                    }
                }
            }, 'Stats fetched successfully');
    } catch (error: any) {
        console.error('Dashboard Stats API Error:', error);
        return apiError('Internal Server Error', 500);
    } finally {
        if (redisClient) await redisClient.disconnect();
    }
}
