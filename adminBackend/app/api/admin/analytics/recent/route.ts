import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';

export async function GET(req: NextRequest) {
    try {
        const [likes, retweets, replies] = await Promise.all([
            prisma.like.findMany({
                take: 20,
                orderBy: { createdAt: 'desc' },
                include: { 
                    user: { select: { id: true, profile: { select: { name: true, handle: true, avatar: true } } } }, 
                    post: { select: { id: true, content: true } } 
                }
            }),
            prisma.retweet.findMany({
                take: 20,
                orderBy: { createdAt: 'desc' },
                include: { 
                    user: { select: { id: true, profile: { select: { name: true, handle: true, avatar: true } } } }, 
                    post: { select: { id: true, content: true } } 
                }
            }),
            prisma.post.findMany({
                where: { replyToId: { not: null } },
                take: 20,
                orderBy: { createdAt: 'desc' },
                include: { 
                    user: { select: { id: true, profile: { select: { name: true, handle: true, avatar: true } } } }, 
                    replyTo: { select: { id: true, content: true } } 
                }
            })
        ]);

        const mapUser = (u: any) => ({
            id: u?.id,
            name: u?.profile?.name || 'Unknown User',
            handle: u?.profile?.handle || '',
            avatar: u?.profile?.avatar || ''
        });

        const events = [
            ...likes.map(l => ({ 
                type: 'LIKE', 
                id: `like_${l.id}`, 
                user: mapUser(l.user), 
                postId: l.post?.id,
                targetContent: l.post?.content || 'Media Content', 
                createdAt: l.createdAt 
            })),
            ...retweets.map(r => ({ 
                type: 'RETWEET', 
                id: `rt_${r.id}`, 
                user: mapUser(r.user), 
                postId: r.post?.id,
                targetContent: r.post?.content || 'Media Content', 
                createdAt: r.createdAt 
            })),
            ...replies.map(r => ({ 
                type: 'REPLY', 
                id: `rpl_${r.id}`, 
                user: mapUser(r.user), 
                postId: r.replyTo?.id,
                content: r.content, 
                targetContent: r.replyTo?.content || 'Media Content', 
                createdAt: r.createdAt 
            }))
        ];

        events.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        
        return Response.json({ success: true, data: events.slice(0, 30) });
    } catch (error: any) {
        console.error('[Analytics] Recent endpoint error:', error);
        return Response.json({ success: false, error: error.message }, { status: 500 });
    }
}
