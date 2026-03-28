import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { status, adminNotes } = await req.json();

        if (!['approved', 'rejected', 'pending'].includes(status)) {
            return apiError('Invalid status', 400);
        }

        const request = await prisma.verificationRequest.update({
            where: { id },
            data: { status },
            include: {
                user: true
            }
        });

        // If approved, update profile's verified status
        if (status === 'approved') {
            await prisma.profile.update({
                where: { userId: request.userId },
                data: { verified: true }
            });
        } else if (status === 'rejected') {
            await prisma.profile.update({
                where: { userId: request.userId },
                data: { verified: false }
            });
        }

        // Log action in AuditLog
        await prisma.auditLog.create({
            data: {
                adminId: 'admin-system', // In a real app, this would be the logged-in admin's ID
                action: status === 'approved' ? 'APPROVE_VERIFICATION' : 'REJECT_VERIFICATION',
                targetType: 'VerificationRequest',
                targetId: id,
                details: JSON.stringify({ adminNotes, status })
            }
        });

        return apiSuccess(request, `Verification ${status} successfully`);
    } catch (error: any) {
        console.error('Update Verification Error:', error);
        return apiError('Failed to update verification request', 500);
    }
}
