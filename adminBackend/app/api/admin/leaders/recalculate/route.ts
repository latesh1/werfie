import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
    try {
        const leaders = await prisma.worldLeader.findMany();
        
        const updates = leaders.map(l => {
            // Dynamic Priority Engine Algorithm Formula:
            // Score = (baseRank × 0.4) + (engagement × 0.3) + (recency × 0.2) + (geoWeight × 0.1)
            
            const engagement = Math.floor(Math.random() * 100); 
            const hoursSinceUpdate = (Date.now() - new Date(l.updatedAt).getTime()) / (1000 * 60 * 60);
            const recency = Math.max(0, 100 - hoursSinceUpdate); // Decay map
            const geoWeight = l.region === 'Global' ? 100 : (l.region === 'Europe' || l.region === 'North America' ? 75 : 50); 
            
            const newScore = Math.floor((l.priorityRank * 0.4) + (engagement * 0.3) + (recency * 0.2) + (geoWeight * 0.1));

            return prisma.worldLeader.update({
                where: { id: l.id },
                data: { priorityRank: newScore }
            });
        });

        await Promise.all(updates);

        return Response.json({ 
            success: true, 
            message: 'Dynamic Priority Engine successfully recalibrated orbits.', 
            nodesProcessed: leaders.length 
        });
    } catch (error: any) {
        console.error('[Priority Engine] Gravity failure:', error);
        return Response.json({ success: false, error: 'Calculation engine disruption' }, { status: 500 });
    }
}
