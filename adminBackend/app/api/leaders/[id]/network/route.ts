import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        
        // Fetch relations where this leader is source or target
        const relations = await (prisma as any).diplomaticRelation.findMany({
            where: { OR: [{ sourceId: id }, { targetId: id }] },
            include: {
                source: { select: { id: true, leaderName: true, region: true, profileImage: true } },
                target: { select: { id: true, leaderName: true, region: true, profileImage: true } }
            }
        });

        // Format into nodes and edges for 3D force-directed graph interpolation
        const nodesMap = new Map();
        const edges: any[] = [];

        relations.forEach((r: any) => {
            if (!nodesMap.has(r.sourceId) && r.source) nodesMap.set(r.sourceId, { ...r.source });
            if (!nodesMap.has(r.targetId) && r.target) nodesMap.set(r.targetId, { ...r.target });
            
            edges.push({
                source: r.sourceId,
                target: r.targetId,
                type: r.relationType,
                status: r.status
            });
        });

        return Response.json({
            success: true,
            data: {
                nodes: Array.from(nodesMap.values()),
                edges
            }
        });
    } catch (error: any) {
        console.error('[Diplomatic Graph] Network routing error:', error);
        return Response.json({ success: false, error: 'Interpolation of diplomatic framework failed' }, { status: 500 });
    }
}
