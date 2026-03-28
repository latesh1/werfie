import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

// DELETE /api/admin/communities/[id]
export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        await prisma.community.delete({ where: { id } });
        return apiSuccess({}, 'Community deleted successfully');
    } catch (error: any) {
        console.error('Delete Community Error:', error);
        return apiError('Failed to delete community', 500);
    }
}

// PATCH /api/admin/communities/[id] — update name/description/avatar
export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const body = await req.json();
        const { name, description, avatar } = body;

        const updateData: any = {};
        if (name !== undefined) updateData.name = name.trim();
        if (description !== undefined) updateData.description = description.trim();
        if (avatar !== undefined) updateData.avatar = avatar?.trim() || null;

        const community = await prisma.community.update({
            where: { id },
            data: updateData
        });

        return apiSuccess({ community }, 'Community updated successfully');
    } catch (error: any) {
        console.error('Update Community Error:', error);
        return apiError('Failed to update community', 500);
    }
}
