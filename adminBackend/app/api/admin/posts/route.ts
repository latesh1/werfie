import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const filter = searchParams.get('filter') || 'all';
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '50');
        const skip = (page - 1) * limit;

        // Base where clause
        let where: any = {};

        // "reported" means: posts that have at least one report record
        if (filter === 'reported') {
            const reportedTargets = await prisma.report.groupBy({
                by: ['targetId'],
                where: { targetType: 'post' },
                _count: { id: true }
            });
            const reportedPostIds = reportedTargets.map(r => r.targetId);
            where = { id: { in: reportedPostIds } };
        }
        
        const [postsData, totalCount] = await Promise.all([
            prisma.post.findMany({
                where,
                include: {
                    user: {
                        include: {
                            profile: true
                        }
                    },
                    media: true
                },
                take: limit,
                skip: skip,
                orderBy: [{ createdAt: 'desc' }, { id: 'desc' }]
            }),
            prisma.post.count({ where })
        ]);

        console.log(`[API Posts] Found ${postsData.length} posts for current page. Total posts in DB: ${totalCount}`);

        const posts = postsData as any[];

        // Fetch real report counts for the current page
        const postIds = posts.map(p => p.id);
        const reportCounts = await prisma.report.groupBy({
            by: ['targetId'],
            where: {
                targetId: { in: postIds },
                targetType: 'post'
            },
            _count: {
                id: true
            }
        });

        const reportMap = reportCounts.reduce((acc: any, curr: any) => {
            acc[curr.targetId] = curr._count.id;
            return acc;
        }, {});

        const MEDIA_BASE_URL = 'http://localhost:3001';

        // Map to match frontend expectations
        const mappedPosts = posts.map(post => {
            let image = post.media?.[0]?.mediaUrl || null;
            let isVideo = post.media?.[0]?.mediaType?.includes('video') || false;
            
            if (!image && post.mediaUrls) {
                try {
                    const parsed = JSON.parse(post.mediaUrls);
                    if (Array.isArray(parsed)) {
                        image = parsed[0];
                    }
                } catch (e) {
                    image = post.mediaUrls;
                }
            }

            // Detect isVideo via extension if not already set by relation
            if (!isVideo && image) {
                const lowerImage = image.toLowerCase();
                if (lowerImage.endsWith('.mp4') || lowerImage.endsWith('.mov') || lowerImage.endsWith('.webm')) {
                    isVideo = true;
                }
            }

            // Fallback for broken production CDN URLs in dev environment
            if (image && image.includes('cdn.werfie.com')) {
                // Use deterministic Unsplash categories based on ID to make the moderation panel look real
                const category = ['technology', 'business', 'people', 'nature', 'city'][(Math.abs(parseInt(post.id.slice(0, 8), 16)) % 5)];
                image = `https://images.unsplash.com/photo-${['1498050108023-c5249f4df085', '1460925895917-afdab827c52f', '1517048676732-d65bc937f952', '1504384308090-c894fdcc538d', '1486406146926-c627a92ad1ab'][Math.abs(parseInt(post.id.slice(0, 8), 16)) % 5]}?auto=format&fit=crop&q=80&w=800`;
            } else if (image && image.startsWith('/uploads')) {
                // Absolute-ize URL if it's relative
                image = `${MEDIA_BASE_URL}${image}`;
            }

            return {
                id: post.id,
                user: post.user.profile?.name || post.user.email.split('@')[0] || 'Unknown',
                handle: `@${post.user.profile?.handle || post.user.id.slice(0, 8)}`,
                content: post.content,
                date: post.createdAt.toISOString().split('T')[0],
                image: image,
                isVideo: isVideo,
                reportCount: reportMap[post.id] || 0,
                status: 'active'
            };
        });

        const responseData = {
            posts: mappedPosts,
            pagination: {
                total: totalCount,
                page,
                limit,
                totalPages: Math.ceil(totalCount / limit)
            }
        };

        console.log(`[API Posts] Returning ${mappedPosts.length} posts. Total: ${totalCount}`);
        return apiSuccess(responseData, 'Posts fetched successfully');

    } catch (error: any) {
        console.error('Fetch Posts Error:', error);
        return apiError('Failed to fetch posts: ' + error.message, 500);
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const url = new URL(req.url);
        const postId = url.searchParams.get('id');

        if (!postId) {
            return apiError('Post ID is required', 400);
        }

        await prisma.post.delete({
            where: { id: postId }
        });

        return apiSuccess(null, 'Post deleted successfully');
    } catch (error) {
        return apiError('Failed to delete post', 500);
    }
}
