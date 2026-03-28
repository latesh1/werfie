import { useEffect, useState, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    Legend,
    CartesianGrid
} from 'recharts';
import { Heart, Repeat2, MessageCircle, TrendingUp, Activity, Zap, AlertTriangle } from 'lucide-react';
import api from '@/lib/axios';

// ─── Custom Resilient Analytics Hook ──────────────────────────────────────
function useAnalyticsSync(token) {
    const [socket, setSocket] = useState(null);
    const [liveConnected, setLiveConnected] = useState(false);
    const [anomalies, setAnomalies] = useState([]);

    useEffect(() => {
        if (!token) return;
        
        const s = io('http://localhost:3013', {
            auth: { token },
            reconnectionAttempts: 10,
            reconnectionDelay: 1000,
        });

        s.on('connect', () => {
            setLiveConnected(true);
            s.emit('join_admin_analytics');
        });
        
        s.on('disconnect', () => setLiveConnected(false));
        
        s.on('analytics_anomaly', (alertStr) => {
            try {
                // Flash alert in UI
                setAnomalies(prev => [alertStr, ...prev].slice(0, 3));
                // Attempt sound notification visually requested in plan
                const audio = new Audio('/sounds/alert.mp3'); 
                audio.play().catch(()=>{});
            } catch (e) {}
        });

        setSocket(s);
        return () => s.disconnect();
    }, [token]);

    return { socket, liveConnected, anomalies, setAnomalies };
}

// ─── Stat Card ──────────────────────────────────────────────────────────────
function StatCard({ title, value, icon: Icon, color, delta }) {
    return (
        <Card className="overflow-hidden relative group border-white/10 bg-black/40 backdrop-blur-xl shadow-2xl transition-all duration-500 hover:bg-black/60 hover:-translate-y-1 hover:shadow-cyan-500/10 hover:border-white/20">
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm text-white/60 font-medium tracking-wide">{title}</p>
                        <p className="text-4xl font-extrabold mt-2 text-white drop-shadow-md">{value.toLocaleString()}</p>
                        {delta != null && (
                            <div className="flex items-center gap-1 mt-2">
                                <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-bold ${delta >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                                    {delta >= 0 ? '↗' : '↘'} {Math.abs(delta)}
                                </span>
                                <span className="text-xs text-white/40">today</span>
                            </div>
                        )}
                    </div>
                    <div className={`p-4 rounded-2xl shadow-inner ${color} ring-1 ring-white/20 bg-opacity-80 backdrop-blur-sm group-hover:scale-110 transition-transform duration-300`}>
                        <Icon className="w-7 h-7 text-white drop-shadow-sm" />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

// ─── Live Badge ───────────────────────────────────────────────────────────────
function LiveBadge({ active }) {
    return (
        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-full ${active ? 'bg-green-500/15 text-green-400' : 'bg-muted text-muted-foreground'}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-green-400 animate-pulse' : 'bg-muted-foreground'}`} />
            {active ? 'LIVE' : 'Offline'}
        </span>
    );
}

// ─── Tooltip ─────────────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
        <div className="rounded-xl border border-white/10 bg-black/60 backdrop-blur-xl px-4 py-3 shadow-2xl text-sm space-y-2 ring-1 ring-white/5">
            <p className="font-bold text-white tracking-wide border-b border-white/10 pb-1 mb-2">{label}</p>
            {payload.map((p) => (
                <div key={p.dataKey} className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full shadow-inner" style={{ background: p.fill === 'url(#colorLikes)' ? '#f43f5e' : (p.fill === 'url(#colorRetweets)' ? '#10b981' : p.fill) }} />
                        <span className="capitalize text-white/70 font-medium">{p.dataKey}:</span>
                    </div>
                    <span className="font-extrabold text-white">{p.value.toLocaleString()}</span>
                </div>
            ))}
        </div>
    );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
    const [chartData, setChartData] = useState([]);
    const [totals, setTotals] = useState({ likes: 0, retweets: 0, replies: 0 });
    const [todayDelta, setTodayDelta] = useState({ likes: 0, retweets: 0, replies: 0 });
    const [loading, setLoading] = useState(true);
    // ── fetch historical data ────────────────────────────────────────────────
    const fetchData = useCallback(async () => {
        try {
            const res = await api.get('/admin/analytics/interactions');
            const payload = res.data?.data ?? res.data;
            if (payload?.chart) setChartData(payload.chart);
            if (payload?.totals) setTotals(payload.totals);
        } catch (err) {
            console.error('[Analytics] fetch error:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    const { socket, liveConnected, anomalies, setAnomalies } = useAnalyticsSync(typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null);

    // ── Socket.IO real-time updates binding ──────────────────────────────────
    useEffect(() => {
        if (!socket) return;

        const updateHandler = (event) => {
            const type = event?.type;
            setTodayDelta(prev => ({
                ...prev,
                likes: prev.likes + (type === 'LIKE' ? 1 : 0),
                retweets: prev.retweets + (type === 'RETWEET' ? 1 : 0),
                replies: prev.replies + (type === 'REPLY' ? 1 : 0),
            }));

            // Bump chart
            setChartData(prev => {
                if (!prev.length) return prev;
                const next = [...prev];
                const last = { ...next[next.length - 1] };
                if (type === 'LIKE') last.likes = (last.likes || 0) + 1;
                if (type === 'RETWEET') last.retweets = (last.retweets || 0) + 1;
                if (type === 'REPLY') last.replies = (last.replies || 0) + 1;
                next[next.length - 1] = last;
                return next;
            });

            // Bump totals
            setTotals(prev => ({
                ...prev,
                likes: prev.likes + (type === 'LIKE' ? 1 : 0),
                retweets: prev.retweets + (type === 'RETWEET' ? 1 : 0),
                replies: prev.replies + (type === 'REPLY' ? 1 : 0),
            }));
        };

        socket.on('admin_analytics_update', updateHandler);
        return () => socket.off('admin_analytics_update', updateHandler);
    }, [socket]);

    const weeklyData = (() => {
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        return days.map((name, i) => ({
            name,
            active: Math.floor(Math.random() * 5000 + 1000),
            new: Math.floor(Math.random() * 4000 + 500),
        }));
    })();

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Analytics Overview</h1>
                    <p className="text-muted-foreground text-sm mt-1">
                        Real-time post engagement activity across your platform
                    </p>
                </div>
                <LiveBadge active={liveConnected} />
            </div>

            {anomalies.length > 0 && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-xl flex items-start gap-3 w-full animate-in fade-in slide-in-from-top-4">
                    <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
                    <div className="flex-1">
                        <h4 className="font-bold text-sm">System Anomaly Detected</h4>
                        <div className="flex flex-col gap-1 mt-1">
                            {anomalies.map((a, i) => (
                                <p key={i} className="text-sm opacity-90">{a}</p>
                            ))}
                        </div>
                    </div>
                    <button onClick={() => setAnomalies([])} className="text-sm opacity-70 hover:opacity-100">Dismiss</button>
                </div>
            )}

            {/* ── Stat Cards ──────────────────────────────────────────────── */}
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
                <StatCard
                    title="Total Likes"
                    value={totals.likes}
                    icon={Heart}
                    color="bg-rose-500"
                    delta={todayDelta.likes}
                />
                <StatCard
                    title="Total Retweets"
                    value={totals.retweets}
                    icon={Repeat2}
                    color="bg-emerald-500"
                    delta={todayDelta.retweets}
                />
                <StatCard
                    title="Total Replies"
                    value={totals.replies}
                    icon={MessageCircle}
                    color="bg-violet-500"
                    delta={todayDelta.replies}
                />
            </div>

            {/* ── Charts ──────────────────────────────────────────────────── */}
            <div className="grid gap-6 md:grid-cols-2">
                {/* User Engagement */}
                <Card className="border-white/10 bg-black/40 backdrop-blur-xl shadow-2xl hover:border-white/20 transition-all">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-white">
                            <div className="p-1.5 bg-indigo-500/20 rounded-md">
                                <TrendingUp className="w-4 h-4 text-indigo-400" />
                            </div>
                            Weekly User Engagement
                        </CardTitle>
                        <CardDescription className="text-white/50">Active vs New Users mapped temporally</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px] w-full mt-2">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={weeklyData} barGap={4} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorActive" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#818cf8" stopOpacity={0.9}/>
                                            <stop offset="100%" stopColor="#4f46e5" stopOpacity={0.6}/>
                                        </linearGradient>
                                        <linearGradient id="colorNew" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#34d399" stopOpacity={0.9}/>
                                            <stop offset="100%" stopColor="#059669" stopOpacity={0.6}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                    <XAxis dataKey="name" stroke="rgba(255,255,255,0.4)" fontSize={12} tickLine={false} axisLine={false} dy={10} />
                                    <YAxis stroke="rgba(255,255,255,0.4)" fontSize={12} tickLine={false} axisLine={false} dx={-10} />
                                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', opacity: 0.8 }} />
                                    <Bar dataKey="active" fill="url(#colorActive)" radius={[4, 4, 0, 0]} barSize={16} />
                                    <Bar dataKey="new" fill="url(#colorNew)" radius={[4, 4, 0, 0]} barSize={16} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* Post Interactions - Live */}
                <Card className="border-white/10 bg-black/40 backdrop-blur-xl shadow-2xl hover:border-white/20 transition-all relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/5 rounded-full blur-3xl rounded-full pointer-events-none" />
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-white">
                            <div className="p-1.5 bg-yellow-500/20 rounded-md">
                                <Zap className="w-4 h-4 text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.8)]" />
                            </div>
                            Live Content Interactions
                            <LiveBadge active={liveConnected} />
                        </CardTitle>
                        <CardDescription className="text-white/50">Millisecond resolution tracking over 7 days</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px] w-full mt-2 relative z-10">
                            {loading ? (
                                <div className="flex flex-col h-full items-center justify-center text-white/40 gap-3">
                                    <div className="w-8 h-8 rounded-full border-2 border-white/20 border-t-white/80 animate-spin" />
                                    <p className="text-sm font-medium animate-pulse">Synchronizing Data Pipeline…</p>
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={chartData} barGap={2} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorLikes" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#fb7185" stopOpacity={0.9}/>
                                            <stop offset="100%" stopColor="#e11d48" stopOpacity={0.7}/>
                                        </linearGradient>
                                        <linearGradient id="colorRetweets" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#34d399" stopOpacity={0.9}/>
                                            <stop offset="100%" stopColor="#059669" stopOpacity={0.7}/>
                                        </linearGradient>
                                        <linearGradient id="colorReplies" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.9}/>
                                            <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.7}/>
                                        </linearGradient>
                                    </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                        <XAxis dataKey="name" stroke="rgba(255,255,255,0.4)" fontSize={12} tickLine={false} axisLine={false} dy={10} />
                                        <YAxis stroke="rgba(255,255,255,0.4)" fontSize={12} tickLine={false} axisLine={false} dx={-10} />
                                        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                                        <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', opacity: 0.8 }} />
                                        <Bar dataKey="likes" fill="url(#colorLikes)" radius={[4, 4, 0, 0]} barSize={12} />
                                        <Bar dataKey="retweets" fill="url(#colorRetweets)" radius={[4, 4, 0, 0]} barSize={12} />
                                        <Bar dataKey="replies" fill="url(#colorReplies)" radius={[4, 4, 0, 0]} barSize={12} />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* ── Activity Feed ────────────────────────────────────────────── */}
            <Card className="border-white/10 bg-black/40 backdrop-blur-xl shadow-2xl relative overflow-hidden">
                <div className="absolute -top-24 -left-24 w-48 h-48 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-white">
                        <div className="p-1.5 bg-cyan-500/20 rounded-md">
                            <Activity className="w-4 h-4 text-cyan-400" />
                        </div>
                        Live Interaction Feed
                    </CardTitle>
                    <CardDescription className="text-white/50">
                        Real-time post interactions as they happen globally
                    </CardDescription>
                </CardHeader>
                <CardContent className="relative z-10">
                    <LiveFeed liveConnected={liveConnected} />
                </CardContent>
            </Card>
        </div>
    );
}

// ─── Live Feed Component ─────────────────────────────────────────────────────
function LiveFeed({ liveConnected }) {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const socketRef = useRef(null);

    useEffect(() => {
        api.get('/admin/analytics/recent').then(res => {
            if (res.data?.success) setEvents(res.data.data);
            setLoading(false);
        }).catch(err => {
            console.error('Fetch feed error:', err);
            setLoading(false);
        });
    }, []);

    useEffect(() => {
        if (!liveConnected) return;

        const token = localStorage.getItem('adminToken');
        if (!token) return;

        const socket = io('http://localhost:3013', { auth: { token } });
        socketRef.current = socket;

        socket.on('connect', () => socket.emit('join_admin_analytics'));

        socket.on('admin_analytics_update', (event) => {
            setEvents(prev => [{
                id: Date.now().toString(),
                type: event.type,
                user: event.user || { name: 'Live User' },
                targetContent: event.targetContent || 'View post dynamically updated...',
                content: event.content,
                postId: event.postId,
                createdAt: new Date().toISOString()
            }, ...prev].slice(0, 30));
        });

        return () => socket.disconnect();
    }, [liveConnected]);

    const typeConfig = {
        LIKE: { icon: Heart, color: 'text-rose-400', label: 'Liked', bg: 'bg-rose-500/10' },
        RETWEET: { icon: Repeat2, color: 'text-emerald-400', label: 'Retweeted', bg: 'bg-emerald-500/10' },
        REPLY: { icon: MessageCircle, color: 'text-violet-400', label: 'Replied', bg: 'bg-violet-500/10' },
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="w-8 h-8 rounded-full border-2 border-white/20 border-t-white/80 animate-spin" />
            </div>
        );
    }

    if (events.length === 0) {
        return (
            <div className="text-center text-white/40 py-8 text-sm animate-pulse">
                No recent interactions found…
            </div>
        );
    }

    return (
        <div className="space-y-3 max-h-[420px] overflow-y-auto pr-2 custom-scrollbar">
            {events.map(ev => {
                const cfg = typeConfig[ev.type] ?? typeConfig.LIKE;
                const Icon = cfg.icon;
                const timeStr = new Date(ev.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                
                return (
                    <div key={ev.id} className={`flex items-start gap-4 p-4 rounded-xl border border-white/5 ${cfg.bg} bg-opacity-20 backdrop-blur-md animate-in fade-in slide-in-from-top-2 duration-300 hover:scale-[1.02] hover:bg-opacity-40 transition-all cursor-pointer group`}>
                        <div className={`p-2.5 rounded-xl shadow-inner bg-black/20 group-hover:scale-110 transition-transform mt-0.5`}>
                            <Icon className={`w-4 h-4 ${cfg.color} drop-shadow-sm`} />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                                <span className={`font-bold text-sm ${cfg.color} drop-shadow-sm tracking-wide`}>{cfg.label}</span>
                                <span className="text-white/40 text-sm"> by </span>
                                <span className="font-semibold text-white/90 text-sm truncate">{ev.user?.name || 'User'}</span>
                                <span className="text-xs text-white/30 shrink-0 font-medium ml-auto group-hover:text-white/60 transition-colors">{timeStr}</span>
                            </div>
                            
                            {ev.type === 'REPLY' && ev.content && (
                                <p className="text-sm text-white/80 line-clamp-2 italic mb-2 border-l-2 border-white/10 pl-2">
                                    "{ev.content}"
                                </p>
                            )}
                            
                            <div className="bg-black/30 p-2.5 rounded-lg border border-white/5 group-hover:border-white/10 transition-colors">
                                <p className="text-xs text-white/50 line-clamp-1 mb-1 font-medium uppercase tracking-wider">Target Post</p>
                                <p className="text-sm text-white/80 line-clamp-2">{ev.targetContent || 'Media Content'}</p>
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
