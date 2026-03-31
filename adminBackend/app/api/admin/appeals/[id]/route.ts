import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAuth } from '@/lib/auth';

export async function PATCH(request: Request, context: { params: { id: string } }) {
    try {
        const adminId = await verifyAuth(request);
        if (!adminId) {
            return NextResponse.json({ status: false, message: 'Unauthorized' }, { status: 401 });
        }

        const appealId = context.params.id;
        const body = await request.json();
        const { status, decisionReason, internalNotes } = body;

        if (!status) {
            return NextResponse.json({ status: false, message: 'Status is required' }, { status: 400 });
        }

        const appealReport = await prisma.report.findUnique({
            where: { id: appealId }
        });

        if (!appealReport || appealReport.type !== 'appeal') {
            return NextResponse.json({ status: false, message: 'Appeal not found' }, { status: 404 });
        }

        const updateData: any = {
            status,
        };

        const updatedReport = await prisma.report.update({
            where: { id: appealId },
            data: updateData
        });

        // Audit log action
        await prisma.auditLog.create({
            data: {
                adminId,
                action: 'UPDATE_APPEAL_STATUS',
                targetType: 'appeal',
                targetId: appealId,
                details: JSON.stringify({ status, decisionReason, internalNotes })
            }
        });

        return NextResponse.json({ status: true, data: updatedReport }, { status: 200 });
    } catch (error) {
        console.error('Failed to update appeal:', error);
        return NextResponse.json({ status: false, message: 'Failed to update appeal' }, { status: 500 });
    }
}
