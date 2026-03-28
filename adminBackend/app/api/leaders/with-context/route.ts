import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        
        const leader = await (prisma as any).worldLeader.create({
            data: {
                leaderName: body.leaderName,
                title: body.title,
                institutionId: body.institutionId,
                region: body.region || 'Global',
                country: body.country || 'Global',
                tenureStart: body.tenureStart ? new Date(body.tenureStart) : undefined,
                termNumber: body.termNumber || 1,
                priorityRank: 10
            }
        });

        if (body.diplomaticRelations && Array.isArray(body.diplomaticRelations) && body.diplomaticRelations.length > 0) {
            const relations = body.diplomaticRelations.map((targetId: string) => ({
                sourceId: leader.id,
                targetId,
                relationType: 'alliance',
                status: 'active'
            }));
            await (prisma as any).diplomaticRelation.createMany({ data: relations });
        }

        return Response.json({ 
            success: true, 
            message: 'Temporal Leadership deployed with contextual connections.', 
            data: leader 
        });
    } catch (error: any) {
        console.error('[Context Injector] Genesis failure:', error);
        return Response.json({ success: false, error: 'Contextual framework parsing rejection' }, { status: 500 });
    }
}
