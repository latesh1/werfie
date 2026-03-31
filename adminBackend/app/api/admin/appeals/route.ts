import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAuth } from '@/lib/auth';

export async function GET(request: Request) {
    try {
        const adminId = await verifyAuth(request);
        if (!adminId) {
            return NextResponse.json({ status: false, message: 'Unauthorized' }, { status: 401 });
        }

        const url = new URL(request.url);
        const limit = parseInt(url.searchParams.get('limit') || '50');
        const status = url.searchParams.get('status');
        
        const whereClause: any = {
            type: 'appeal'
        };

        if (status && status !== 'all') {
            whereClause.status = status;
        }

        const reports = await prisma.report.findMany({
            where: whereClause,
            take: limit,
            orderBy: [{ createdAt: 'desc' }],
            include: {
                reporter: {
                    select: {
                        id: true,
                        email: true,
                        profile: { select: { handle: true, name: true, avatar: true } }
                    }
                }
            }
        });

        const formattedAppeals = reports.map(report => ({
            id: report.id,
            userId: report.reporterId,
            user: report.reporter?.profile?.handle ? `@${report.reporter.profile.handle}` : report.reporter.email,
            targetType: report.targetType,
            details: report.reason,
            selectedReason: 'Appeal Submission',
            status: report.status,
            priority: 0,
            date: report.createdAt
        }));

        return NextResponse.json({ status: true, data: formattedAppeals }, { status: 200 });
    } catch (error) {
        console.error('Failed to fetch appeals:', error);
        return NextResponse.json({ status: false, message: 'Failed to fetch appeals' }, { status: 500 });
    }
}
