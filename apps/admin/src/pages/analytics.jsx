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
import { Heart, Repeat2, MessageCircle, TrendingUp, Activity, Zap } from 'lucide-react';
import api from '@/lib/axios';

// ─── Stat Card ──────────────────────────────────────────────────────────────
function StatCard({ title, value, icon: Icon, color, delta }) {
    return (
        <Card className="overflow-hidden">
            <CardContent className="p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm text-muted-foreground font-medium">{title}</p>
                        <p className="text-3xl font-bold mt-1">{value.toLocaleString()}</p>
                        {delta != null && (
                            <p className={`text-xs mt-1 ${delta >= 0 ? 'text-green-500' : 'text-red-400'}`}>
                                {delta >= 0 ? '+' : ''}{delta} today
                            </p>
                        )}
                    </div>
                    <div className={`p-3 rounded-xl ${color}`}>
                        <Icon className="w-6 h-6 text-white" />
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
        <div className="rounded-lg border bg-card px-4 py-3 shadow-xl text-sm space-y-1">
            <p className="font-semibold text-foreground mb-2">{label}</p>
            {payload.map((p) => (
                <div key={p.dataKey} className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: p.fill }} />
                    <span className="capitalize text-muted-foreground">{p.dataKey}:</span>
                    <span className="font-medium">{p.value.toLocaleString()}</span>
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
    const [liveConnected, setLiveConnected] = useState(false);
    const socketRef = useRef(null);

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

    // ── Socket.IO real-time updates ──────────────────────────────────────────
    useEffect(() => {
        const token = localStorage.getItem('adminToken');
        if (!token) return;

        const socket = io('http://localhost:3013', { auth: { token } });
        socketRef.current = socket;

        socket.on('connect', () => {
            setLiveConnected(true);
            socket.emit('join_admin_analytics');
        });

        socket.on('disconnect', () => setLiveConnected(false));

        socket.on('admin_analytics_update', (event) => {
            const type = event?.type; // 'LIKE' | 'RETWEET' | 'REPLY'

            // Increment today's live delta count
            setTodayDelta(prev => ({
                ...prev,
                likes: prev.likes + (type === 'LIKE' ? 1 : 0),
                retweets: prev.retweets + (type === 'RETWEET' ? 1 : 0),
                replies: prev.replies + (type === 'REPLY' ? 1 : 0),
            }));

            // Bump the last bar in the chart (today) live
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
        });

        return () => socket.disconnect();
    }, []);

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
            <div className="grid gap-4 md:grid-cols-2">
                {/* User Engagement */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="w-4 h-4" />
                            Weekly User Engagement
                        </CardTitle>
                        <CardDescription>Active vs New Users</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={weeklyData} barGap={4}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                                    <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <Tooltip content={<CustomTooltip />} />
                                    <Legend />
                                    <Bar dataKey="active" fill="#8884d8" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="new" fill="#82ca9d" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* Post Interactions - Live */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Zap className="w-4 h-4 text-yellow-400" />
                            Post Interactions
                            <LiveBadge active={liveConnected} />
                        </CardTitle>
                        <CardDescription>Likes, Retweets & Replies — last 7 days</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px]">
                            {loading ? (
                                <div className="flex h-full items-center justify-center text-muted-foreground animate-pulse">
                                    Loading chart data…
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={chartData} barGap={2}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                                        <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                        <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                        <Tooltip content={<CustomTooltip />} />
                                        <Legend />
                                        <Bar dataKey="likes" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                                        <Bar dataKey="retweets" fill="#10b981" radius={[4, 4, 0, 0]} />
                                        <Bar dataKey="replies" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* ── Activity Feed ────────────────────────────────────────────── */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Activity className="w-4 h-4" />
                        Live Interaction Feed
                    </CardTitle>
                    <CardDescription>
                        Real-time post interactions as they happen
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <LiveFeed liveConnected={liveConnected} />
                </CardContent>
            </Card>
        </div>
    );
}

// ─── Live Feed Component ─────────────────────────────────────────────────────
function LiveFeed({ liveConnected }) {
    const [events, setEvents] = useState([]);
    const socketRef = useRef(null);

    useEffect(() => {
        const token = localStorage.getItem('adminToken');
        if (!token) return;

        const socket = io('http://localhost:3013', { auth: { token } });
        socketRef.current = socket;

        socket.on('connect', () => socket.emit('join_admin_analytics'));

        socket.on('admin_analytics_update', (event) => {
            setEvents(prev => [{
                id: Date.now(),
                type: event.type,
                postId: event.postId?.substring(0, 8) + '…',
                time: new Date().toLocaleTimeString()
            }, ...prev].slice(0, 20));
        });

        return () => socket.disconnect();
    }, []);

    const typeConfig = {
        LIKE: { icon: Heart, color: 'text-rose-400', label: 'Liked', bg: 'bg-rose-500/10' },
        RETWEET: { icon: Repeat2, color: 'text-emerald-400', label: 'Retweeted', bg: 'bg-emerald-500/10' },
        REPLY: { icon: MessageCircle, color: 'text-violet-400', label: 'Replied', bg: 'bg-violet-500/10' },
    };

    if (!liveConnected) {
        return (
            <div className="text-center text-muted-foreground py-8 text-sm">
                Connect to real-time feed to see live activity…
            </div>
        );
    }

    if (events.length === 0) {
        return (
            <div className="text-center text-muted-foreground py-8 text-sm animate-pulse">
                Waiting for interactions…
            </div>
        );
    }

    return (
        <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
            {events.map(ev => {
                const cfg = typeConfig[ev.type] ?? typeConfig.LIKE;
                const Icon = cfg.icon;
                return (
                    <div key={ev.id} className={`flex items-center gap-3 p-3 rounded-lg ${cfg.bg} animate-in fade-in slide-in-from-top-2 duration-300`}>
                        <div className={`p-1.5 rounded-full ${cfg.bg}`}>
                            <Icon className={`w-4 h-4 ${cfg.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                            <span className={`font-semibold text-sm ${cfg.color}`}>{cfg.label}</span>
                            <span className="text-muted-foreground text-sm"> post </span>
                            <span className="text-xs font-mono text-muted-foreground">{ev.postId}</span>
                        </div>
                        <span className="text-xs text-muted-foreground shrink-0">{ev.time}</span>
                    </div>
                );
            })}
        </div>
    );
}
