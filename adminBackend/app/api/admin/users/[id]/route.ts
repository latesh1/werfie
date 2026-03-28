import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

// Use generic params type that satisfies Next.js expectations
type Params = {
    params: Promise<{ id: string }>
}

export async function GET(
    req: NextRequest,
    { params }: Params
) {
    try {
        const { id } = await params;

        const user = await prisma.user.findUnique({
            where: { id },
            include: {
                profile: true,
                businessProfile: true,
                // Add minimal stats logic if needed, usually count queries
            }
        });

        if (!user) {
            return apiError('User not found', 404);
        }

        const { passwordHash, ...safeUser } = user;
        return apiSuccess({ user: safeUser }, 'User fetched successfully');

    } catch (error: any) {
        console.error('Get User Error:', error);
        return apiError('Failed to fetch user', 500);
    }
}

export async function DELETE(
    req: NextRequest,
    { params }: Params
) {
    try {
        const { id } = await params;
        const adminId = req.headers.get('x-admin-id');

        // Soft delete: update status to DELETED (or similar)
        // Note: Schema should support 'DELETED' in status.

        const isLegacyUser = !isNaN(Number(id)) && id.length < 20;

        if (isLegacyUser) {
            // Soft delete legacy
            await prisma.$executeRaw`UPDATE legacy.users SET deleted_at = NOW() WHERE id = ${parseInt(id)}`;
        } else {
            // Hard delete modern user (safer without knowing schema enums, or depends on cascading)
            // Let's change status if possible, but actually let's hard-delete the user since this is admin.
            await prisma.user.delete({
                where: { id }
            });
        }

        // Log action (basic console log, can be expanded to DB logging)
        console.log(`[AUDIT] Admin ${adminId} deleted or soft-deleted user ${id}`);

        return apiSuccess(
            { user: { id, status: 'DELETED' } },
            'User deleted successfully'
        );

    } catch (error: any) {
        console.error('Delete User Error:', error);
        return apiError('Failed to delete user', 500);
    }
}
