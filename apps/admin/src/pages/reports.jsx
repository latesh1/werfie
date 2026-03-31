import { useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import { toast } from 'sonner';
import * as contentService from '@/services/contentService';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MoreHorizontal, AlertCircle, CheckCircle, ArrowUpRight, RefreshCw, Trash2, UserX, EyeOff } from 'lucide-react';



    // Update dropdown menu items (JSX part will be adjusted later)


export default function ReportsPage() {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('all');

    const fetchReports = useCallback(async () => {
        setLoading(true);
        try {
            const params = activeTab !== 'all' ? { type: activeTab } : {};
            const data = await contentService.getReports(params);
            setReports(Array.isArray(data) ? data : data?.data ?? []);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, [activeTab]);

    useEffect(() => {
        fetchReports();
    }, [fetchReports, activeTab]);

    useRefreshOnFocus(fetchReports);

    // Real-time Event Listener for Reports
    useEffect(() => {
        const token = localStorage.getItem('adminToken');
        if (!token) return;

        const socket = io('http://localhost:3013', {
            auth: { token }
        });

        socket.on('connect', () => {
            console.log('Connected to socket server for Reports real-time updates');
            socket.emit('join_admin_dashboard');
        });

        socket.on('admin_dashboard_update', (event) => {
            if (event.type === 'REPORT_SUBMITTED') {
                toast.warning(`New report submitted: ${event.report?.reason || 'No reason specified'}`);
                fetchReports(); // automatically pull the new report
            }
        });

        return () => {
            socket.disconnect();
        };
    }, [fetchReports]);

    const handleStatusUpdate = async (id, status) => {
        setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
        try {
            await contentService.updateReportStatus(id, status);
            await fetchReports();
        } catch (error) {
            console.error(error);
        }
    };

    const handleDeletePost = async (report) => {
        if (!confirm('Are you sure you want to delete this post?')) return;
        try {
            await contentService.deletePost(report.targetId);
            toast.success('Post successfully deleted.');
            await contentService.updateReportStatus(report.id, 'resolved');
            fetchReports();
        } catch (error) {
            toast.error('Failed to delete the post.');
            console.error(error);
        }
    };

    const handleBanUser = async (report) => {
        // Immediate permanent ban
        if (!confirm('Are you sure you want to permanently ban this user and hide all their posts?')) return;
        try {
            const idToBan = report.targetType === 'user' ? report.targetId : report.targetUserId;
            if (!idToBan) {
                toast.error('Could not determine target user ID.');
                return;
            }
            await contentService.banUserAndHidePosts(idToBan);
            toast.success('User permanently banned and all content hidden.');
            await contentService.updateReportStatus(report.id, 'resolved');
            fetchReports();
        } catch (error) {
            toast.error('Failed to ban the user.');
            console.error(error);
        }
    };

    // Temporary ban for a specific number of days
    const handleBanUserTemporary = async (report) => {
        const daysStr = prompt('Enter number of days to ban this user (e.g., 7):');
        const days = parseInt(daysStr, 10);
        if (isNaN(days) || days <= 0) {
            toast.error('Invalid number of days.');
            return;
        }
        if (!confirm(`Ban this user for ${days} day(s)?`)) return;
        try {
            const idToBan = report.targetType === 'user' ? report.targetId : report.targetUserId;
            if (!idToBan) {
                toast.error('Could not determine target user ID.');
                return;
            }
            // Assume contentService.banUser accepts a duration in days
            await contentService.banUser(idToBan, days);
            toast.success(`User banned for ${days} day(s).`);
            await contentService.updateReportStatus(report.id, 'resolved');
            fetchReports();
        } catch (error) {
            toast.error('Failed to apply temporary ban.');
            console.error(error);
        }
    };

    // Delete user entirely
    const handleDeleteUser = async (report) => {
        if (!confirm('Are you sure you want to permanently delete this user and all their content?')) return;
        try {
            const userId = report.targetType === 'user' ? report.targetId : report.targetUserId;
            if (!userId) {
                toast.error('Could not determine target user ID.');
                return;
            }
            await contentService.deleteUser(userId);
            toast.success('User and all associated content deleted.');
            await contentService.updateReportStatus(report.id, 'resolved');
            fetchReports();
        } catch (error) {
            toast.error('Failed to delete the user.');
            console.error(error);
        }
    };

    // JSX dropdown updates (will be reflected later)


    const getStatusBadge = (status) => {
        switch (status) {
            case 'pending': return <Badge variant="outline" className="border-yellow-500 text-yellow-500">Pending</Badge>;
            case 'resolved': return <Badge variant="outline" className="border-green-500 text-green-500">Resolved</Badge>;
            case 'escalated': return <Badge variant="destructive">Escalated</Badge>;
            default: return <Badge variant="secondary">{status}</Badge>;
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h1 className="text-3xl font-bold tracking-tight">Reports & Abuse</h1>
                <div className="flex items-center gap-2">
                    <div className="flex bg-muted p-1 rounded-lg">
                        {['all', 'post', 'user', 'comment'].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors capitalize ${activeTab === tab ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                            >
                                {tab === 'all' ? 'All' : `${tab}s`}
                            </button>
                        ))}
                    </div>
                </div>
                <Button variant="outline" size="sm" onClick={fetchReports} disabled={loading}>
                    <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            <div className="rounded-xl glass-card overflow-hidden">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Type</TableHead>
                            <TableHead>Target</TableHead>
                            <TableHead>Monitored Content</TableHead>
                            <TableHead>Reporter</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={7} className="h-24 text-center">Loading...</TableCell></TableRow>
                        ) : reports.length === 0 ? (
                            <TableRow><TableCell colSpan={7} className="h-24 text-center">No reports found.</TableCell></TableRow>
                        ) : (
                            reports.map((report) => (
                                <TableRow key={report.id}>
                                    <TableCell className="font-medium">{report.type}</TableCell>
                                    <TableCell>
                                        <span className="capitalize">{report.targetType}</span> #{report.targetId ? report.targetId.substring(0,8) : ''}
                                    </TableCell>
                                    <TableCell>
                                        <p className="text-sm font-medium text-foreground whitespace-pre-wrap break-words" title={report.monitoredContent}>
                                            {report.monitoredContent || 'Missing Content'}
                                        </p>
                                    </TableCell>
                                    <TableCell className="font-medium text-foreground">{report.reporter?.name || report.reporter || "Unknown User"}</TableCell>
                                    <TableCell>{getStatusBadge(report.status)}</TableCell>
                                    <TableCell className="text-muted-foreground">{report.time ? new Date(report.time).toLocaleDateString() : 'N/A'}</TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                    <span className="sr-only">Open menu</span>
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => handleStatusUpdate(report.id, 'resolved')}>
                                                    <CheckCircle className="mr-2 h-4 w-4 text-green-500" /> Mark Resolved
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleStatusUpdate(report.id, 'escalated')}>
                                                    <ArrowUpRight className="mr-2 h-4 w-4 text-red-500" /> Escalate
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleStatusUpdate(report.id, 'pending')}>
                                                    <AlertCircle className="mr-2 h-4 w-4 text-yellow-500" /> Mark Pending
                                                </DropdownMenuItem>
                                                {report.targetType === 'post' && (
                                                    <DropdownMenuItem onClick={() => handleDeletePost(report)}>
                                                        <Trash2 className="mr-2 h-4 w-4 text-pink-500" /> Delete Post
                                                    </DropdownMenuItem>
                                                )}
                                                <DropdownMenuItem onClick={() => handleBanUser(report)}>
                                                    <UserX className="mr-2 h-4 w-4 text-pink-500" /> Permanent Ban
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleBanUserTemporary(report)}>
                                                    <UserX className="mr-2 h-4 w-4 text-orange-500" /> Temp Ban (days)
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleDeleteUser(report)}>
                                                    <UserX className="mr-2 h-4 w-4 text-red-500" /> Delete User
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
