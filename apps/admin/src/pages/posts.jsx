import { useState, useEffect, useCallback, useRef } from 'react';
import * as contentService from '@/services/contentService';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EyeOff, Trash2, CheckCircle, RefreshCw, Video, Play } from 'lucide-react';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { toast } from 'sonner';

const CONTENT_SERVICE_URL = import.meta.env.VITE_CONTENT_SERVICE_URL || 'http://localhost:3003';

export default function PostsPage() {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({ total: 0, totalPages: 0, limit: 50 });

    const [showAll, setShowAll] = useState(false);
    const [allPosts, setAllPosts] = useState([]);
    const [allLoading, setAllLoading] = useState(false);

    const fetchPosts = useCallback(async () => {
        if (showAll) return;
        setLoading(true);
        try {
            const response = await contentService.getPosts(filter === 'reported' ? 'reported' : 'all', page);
            const data = response?.posts || response?.data?.posts || response || [];
            const meta = response?.pagination || response?.data?.pagination || { total: 0, totalPages: 0 };
            
            setPosts(Array.isArray(data) ? data : []);
            setPagination(meta);
        } catch (error) {
            console.error(error);
            toast.error('Failed to load posts');
        } finally {
            setLoading(false);
        }
    }, [filter, page, showAll]);

    const loadAllPosts = useCallback(async () => {
        setAllLoading(true);
        try {
            const filterParam = filter === 'reported' ? 'reported' : 'all';

            // Fetch total first (limit=1 is enough to get pagination metadata).
            const metaResp = await contentService.getPosts(filterParam, 1, 1);
            const total = metaResp?.pagination?.total ?? 0;

            if (!total) {
                setAllPosts([]);
                setPagination({ total: 0, page: 1, limit: 1, totalPages: 0 });
                setShowAll(false);
                return;
            }

            const dataResp = await contentService.getPosts(filterParam, 1, total);
            const data = dataResp?.posts || dataResp?.data?.posts || dataResp?.posts || [];

            setAllPosts(Array.isArray(data) ? data : []);
            setPagination({
                total,
                page: 1,
                limit: total,
                totalPages: 1,
            });
            setShowAll(true);
        } catch (error) {
            console.error(error);
            toast.error('Failed to load all posts');
        } finally {
            setAllLoading(false);
        }
    }, [filter]);

    useEffect(() => {
        fetchPosts();
    }, [fetchPosts]);

    useRefreshOnFocus(fetchPosts);

    const handleAction = async (postId, action) => {
        try {
            if (action === 'delete') {
                await contentService.deletePost(postId);
                await fetchPosts();
                toast.success('Post deleted');
            } else if (action === 'hide') {
                await contentService.hidePost(postId);
                await fetchPosts();
                toast.success('Post hidden');
            } else if (action === 'dismiss') {
                await fetchPosts();
                toast.success('Reports dismissed');
            }
        } catch (error) {
            console.error(error);
            toast.error('Action failed');
        }
    };

    const handlePageChange = (newPage) => {
        setPage(newPage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Post Moderation</h1>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Managing {pagination.total.toLocaleString()} posts across {pagination.totalPages} pages
                    </p>
                </div>
                <Button variant="outline" size="sm" onClick={showAll ? loadAllPosts : fetchPosts} disabled={showAll ? allLoading : loading}>
                    <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            <Tabs defaultValue="all" onValueChange={(v) => { setFilter(v); setPage(1); setShowAll(false); }}>
                <TabsList className="bg-black/20 border border-white/10 p-1">
                    <TabsTrigger value="all" className="data-[state=active]:bg-white/10">All Posts</TabsTrigger>
                    <TabsTrigger value="reported" className="data-[state=active]:bg-white/10">Reported Only</TabsTrigger>
                </TabsList>

                <TabsContent value="all" className="space-y-6 pt-4">
                    {showAll ? (
                        allLoading ? (
                            <div className="py-20 text-center opacity-50 italic">Loading all posts...</div>
                        ) : (
                            <VirtualPostsList posts={allPosts} onAction={handleAction} />
                        )
                    ) : loading ? (
                        <div className="py-20 text-center opacity-50 italic">Scanning database...</div>
                    ) : (
                        <>
                            <PostsGrid posts={posts} onAction={handleAction} />
                            <Pagination 
                                current={page} 
                                total={pagination.totalPages} 
                                onPageChange={handlePageChange} 
                            />
                        </>
                    )}
                </TabsContent>
                <TabsContent value="reported" className="space-y-6 pt-4">
                    {showAll ? (
                        allLoading ? (
                            <div className="py-20 text-center opacity-50 italic">Loading all reported posts...</div>
                        ) : (
                            <VirtualPostsList posts={allPosts} onAction={handleAction} />
                        )
                    ) : loading ? (
                        <div className="py-20 text-center opacity-50 italic">Filtering reports...</div>
                    ) : (
                        <>
                            <PostsGrid posts={posts} onAction={handleAction} />
                            <Pagination 
                                current={page} 
                                total={pagination.totalPages} 
                                onPageChange={handlePageChange} 
                            />
                        </>
                    )}
                </TabsContent>
            </Tabs>

            <div className="flex items-center justify-end pt-2">
                <Button
                    variant="default"
                    size="sm"
                    onClick={loadAllPosts}
                    disabled={allLoading}
                    className="bg-white/10 hover:bg-white/15"
                >
                    {allLoading ? 'Loading All...' : `Show All (${pagination.total?.toLocaleString?.() ?? pagination.total ?? 0})`}
                </Button>
            </div>
        </div>
    );
}

function Pagination({ current, total, onPageChange }) {
    if (total <= 1) return null;

    const pages = [];
    let start = Math.max(1, current - 2);
    let end = Math.min(total, start + 4);
    if (end === total) start = Math.max(1, end - 4);

    for (let i = start; i <= end; i++) pages.push(i);

    return (
        <div className="flex items-center justify-center gap-2 py-8 border-t border-white/5 mt-8">
            <Button 
                variant="outline" 
                size="sm" 
                disabled={current === 1}
                onClick={() => onPageChange(current - 1)}
                className="bg-black/20 border-white/10 hover:bg-white/5"
            >
                Previous
            </Button>
            {start > 1 && <span className="text-muted-foreground mx-1 text-xs">...</span>}
            {pages.map(p => (
                <Button 
                    key={p} 
                    variant={p === current ? "default" : "outline"} 
                    size="sm"
                    className={`w-10 border-white/10 ${p === current ? 'bg-primary' : 'bg-black/20 hover:bg-white/5'}`}
                    onClick={() => onPageChange(p)}
                >
                    {p}
                </Button>
            ))}
            {end < total && <span className="text-muted-foreground mx-1 text-xs">...</span>}
            <Button 
                variant="outline" 
                size="sm" 
                disabled={current === total}
                onClick={() => onPageChange(current + 1)}
                className="bg-black/20 border-white/10 hover:bg-white/5"
            >
                Next
            </Button>
        </div>
    );
}

function resolveMedia(post) {
    const mediaItems = Array.isArray(post.media) ? post.media : [];
    if (mediaItems.length === 0) {
        return {
            imageUrl: typeof post.image === 'string' && post.image.trim() ? post.image : null,
            isVideo: !!post.isVideo,
        };
    }

    const primary = mediaItems[0];
    const baseUrl = CONTENT_SERVICE_URL.replace(/\/+$/, '');

    const rawUrl = primary.thumbnailUrl || primary.mediaUrl || post.image || null;
    const fullUrl = rawUrl
        ? (rawUrl.startsWith('http') ? rawUrl : `${baseUrl}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`)
        : null;

    return {
        imageUrl: fullUrl,
        isVideo: primary.mediaType === 'video' || primary.mediaType === 'audio' || !!post.isVideo,
    };
}

function PostCard({ post, onAction }) {
    const media = resolveMedia(post);

    return (
        <Card
            key={post.id}
            className="w-full flex flex-col border-white/10 bg-black/40 backdrop-blur-sm hover:border-white/20 transition-all group overflow-hidden"
        >
            <CardHeader className="flex flex-row items-center gap-3 p-4 pb-2">
                <Avatar className="h-9 w-9 border border-white/10 shadow-lg">
                    <AvatarFallback className="bg-primary/20 text-primary text-xs font-bold">
                        {typeof post.user === 'string' && post.user.length > 0 ? post.user.charAt(0) : '?'}
                    </AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                    <span className="font-semibold text-sm tracking-tight">{post.user}</span>
                    <span className="text-[10px] text-muted-foreground font-medium opacity-70 uppercase tracking-wider">{post.handle}</span>
                </div>
                <div className="ml-auto flex gap-2">
                    {media.isVideo && (
                        <Badge variant="secondary" className="bg-blue-500/10 text-blue-400 border-blue-500/20 gap-1 h-6 px-2 text-[10px]">
                            <Video className="h-3 w-3" /> Video
                        </Badge>
                    )}
                    {post.reportCount > 0 && (
                        <Badge variant="destructive" className="animate-pulse shadow-lg shadow-red-900/40 h-6 px-2 text-[10px]">
                            {post.reportCount} Reports
                        </Badge>
                    )}
                </div>
            </CardHeader>
            <CardContent className="p-4 flex-1">
                <p className="text-sm leading-relaxed mb-4 text-gray-200 line-clamp-3">{post.content}</p>
                <div className="relative group/media rounded-lg overflow-hidden bg-muted aspect-video border border-white/5 shadow-inner">
                    {media.imageUrl ? (
                        <img
                            src={media.imageUrl}
                            alt="Post content"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover/media:scale-110"
                            onError={(e) => {
                                // Keep the aspect-video box height stable for virtualization
                                e.currentTarget.style.visibility = 'hidden';
                            }}
                        />
                    ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-xs">
                            No media
                        </div>
                    )}
                    {media.isVideo && media.imageUrl && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover/media:bg-black/20 transition-all duration-300">
                            <div className="bg-white/10 backdrop-blur-xl p-4 rounded-full border border-white/20 shadow-2xl scale-90 group-hover/media:scale-100 transition-transform">
                                <Play className="h-7 w-7 text-white fill-white ml-0.5" />
                            </div>
                        </div>
                    )}
                </div>
                <div className="mt-4 text-[9px] uppercase tracking-[0.2em] text-muted-foreground font-bold opacity-40">
                    Posted {post.date}
                </div>
            </CardContent>
            <CardFooter className="p-3 border-t border-white/5 bg-black/40 flex justify-between gap-1">
                <Button
                    variant="ghost"
                    size="sm"
                    className="flex-1 h-8 text-[10px] font-bold uppercase tracking-wider hover:bg-green-500/10 hover:text-green-400 transition-colors"
                    onClick={() => onAction(post.id, 'dismiss')}
                >
                    <CheckCircle className="mr-2 h-3 w-3" /> Keep
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    className="flex-1 h-8 text-[10px] font-bold uppercase tracking-wider hover:bg-yellow-500/10 hover:text-yellow-400 transition-colors"
                    onClick={() => onAction(post.id, 'hide')}
                >
                    <EyeOff className="mr-2 h-3 w-3" /> Hide
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    className="flex-1 h-8 text-[10px] font-bold uppercase tracking-wider text-red-500 hover:bg-red-500/10 hover:text-red-400 transition-colors"
                    onClick={() => onAction(post.id, 'delete')}
                >
                    <Trash2 className="mr-2 h-3 w-3" /> Delete
                </Button>
            </CardFooter>
        </Card>
    );
}

function PostsGrid({ posts, onAction }) {
    if (posts.length === 0) {
        return (
            <div className="py-20 text-center text-muted-foreground bg-black/20 rounded-xl border border-dashed border-white/10">
                No posts found matching the criteria.
            </div>
        );
    }

    return (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {posts.map((post) => (
                <PostCard key={post.id} post={post} onAction={onAction} />
            ))}
        </div>
    );
}

function VirtualPostsList({ posts, onAction }) {
    const parentRef = useRef(null);

    const rowVirtualizer = useVirtualizer({
        count: posts.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => 420,
        overscan: 6,
    });

    const virtualItems = rowVirtualizer.getVirtualItems();

    return (
        <div
            ref={parentRef}
            className="h-[75vh] overflow-auto rounded-xl border border-white/10 bg-black/20"
        >
            <div
                style={{
                    height: `${rowVirtualizer.getTotalSize()}px`,
                    position: 'relative',
                    width: '100%',
                }}
            >
                {virtualItems.map((virtualRow) => {
                    const post = posts[virtualRow.index];
                    return (
                        <div
                            key={post.id}
                            style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: '100%',
                                transform: `translateY(${virtualRow.start}px)`,
                                paddingBottom: '12px',
                            }}
                        >
                            <PostCard post={post} onAction={onAction} />
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
