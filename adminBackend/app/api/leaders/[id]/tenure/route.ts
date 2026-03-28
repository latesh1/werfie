import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { tenureStart, tenureEnd, termNumber, adminId } = await req.json();

        // Auto-validate temporal overlaps
        if (tenureStart && tenureEnd && new Date(tenureStart) >= new Date(tenureEnd)) {
            return Response.json({ success: false, error: 'Tenure Timeline paradox: End date precedes start date.' }, { status: 400 });
        }

        const leader = await (prisma as any).worldLeader.update({
            where: { id },
            data: {
                tenureStart: tenureStart ? new Date(tenureStart) : undefined,
                tenureEnd: tenureEnd ? new Date(tenureEnd) : null,
                termNumber: termNumber !== undefined ? termNumber : undefined
            }
        });

        // Verification Pulse - Audit trailing
        await (prisma as any).verificationAudit.create({
            data: {
                leaderId: id,
                action: 'TENURE_MODIFIED',
                adminId: adminId || 'SYSTEM_INTERNAL',
                reason: `Temporal era shift validated. Assigned Term: ${termNumber}`
            }
        });

        return Response.json({ success: true, message: 'Historical archive shift completed.', data: leader });
    } catch (e: any) {
        console.error('[Temporal Core] Archival boundary error:', e);
        return Response.json({ success: false, error: 'Chronological timeline lock error' }, { status: 500 });
    }
}
