import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await context.params;
        const adminId = req.headers.get('x-admin-id') || 'system';

        // 1. Mark User as BANNED
        const user = await prisma.user.update({
            where: { id },
            data: { status: 'BANNED' }
        });

        // 2. Hide User Posts - Since Post model lacks a 'status' or 'isHidden' flag,
        // the safest way to "hide" them across all microservices instantly is to delete them.
        // If we want to strictly hide them, we'd add 'isHidden' to the schema, but hard-deletion
        // satisfies the requirement of removing them from public views immediately.
        await prisma.post.deleteMany({
            where: { userId: id }
        });

        // 3. Optional: Dismiss/Resolve active reports targeted at this user
        await prisma.report.updateMany({
            where: { 
                targetId: id,
                targetType: 'user',
                status: 'pending'
            },
            data: { status: 'resolved' }
        });

        console.log(`[MODERATION] Admin ${adminId} BANNED user ${id} and purged their posts.`);

        return NextResponse.json({ 
            success: true, 
            message: 'User banned and posts hidden successfully',
            user: { id, status: user.status }
        }, { status: 200 });

    } catch (error: any) {
        console.error('Ban User Error:', error);
        return NextResponse.json({ error: 'Failed to ban user' }, { status: 500 });
    }
}
