import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
    try {
        const { region, adminId } = await req.json();
        if (!region) return Response.json({ error: 'Geopolitical Zone designation required' }, { status: 400 });

        const unverified = await prisma.worldLeader.findMany({ where: { region, verifiedStatus: false } });
        
        await prisma.worldLeader.updateMany({ 
            where: { region, verifiedStatus: false }, 
            data: { verifiedStatus: true } 
        });

        const audits = unverified.map(l => ({
            leaderId: l.id,
            action: 'VERIFIED_BULK',
            adminId: adminId || 'SYSTEM_CMD',
            reason: `Geopolitical Zone Authority override targeting: ${region}`
        }));

        if (audits.length > 0) {
            await (prisma as any).verificationAudit.createMany({ data: audits });
        }

        return Response.json({ 
            success: true, 
            message: `Matrix successfully flipped. Transmitting Pulse globally.`,
            verifiedCount: audits.length, 
            zone: region 
        });
    } catch (error: any) {
        console.error('[Bulk Verify] Operation restricted:', error);
        return Response.json({ success: false, error: 'Geopolitical zone override declined' }, { status: 500 });
    }
}
