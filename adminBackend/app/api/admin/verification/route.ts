import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const status = searchParams.get('status') || undefined;

        const requests = await prisma.verificationRequest.findMany({
            where: status ? { status } : {},
            include: {
                user: {
                    include: {
                        profile: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        // Map to a cleaner format for the frontend
        const formattedRequests = requests.map(r => ({
            id: r.id,
            userId: r.userId,
            user: r.user.profile?.handle || r.user.email.split('@')[0],
            name: r.user.profile?.name || 'Unknown',
            handle: r.user.profile?.handle || 'unknown',
            avatar: r.user.profile?.avatar,
            type: 'Individual', // Default for standard
            date: r.createdAt.toLocaleDateString(),
            doc: 'Identity Document', // Dummy name for evidence
            status: r.status.charAt(0).toUpperCase() + r.status.slice(1), // Title Case for frontend
            createdAt: r.createdAt,
            submittedAt: r.createdAt, // For frontend compatibility
            category: 'Standard'
        }));

        return apiSuccess(formattedRequests, 'Verification requests fetched successfully');
    } catch (error: any) {
        console.error('Fetch Verification Error:', error);
        return apiError('Failed to fetch verification requests', 500);
    }
}
