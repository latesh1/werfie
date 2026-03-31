import { useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ChevronRight, Home, ArrowUpDown, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import * as contentService from '@/services/contentService';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';

export default function UserReportsPage() {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchReports = useCallback(async () => {
        setLoading(true);
        try {
            // Fetch reports targeted specifically at users
            const data = await contentService.getReports({ type: 'user' });
            setReports(Array.isArray(data) ? data : data?.data ?? []);
        } catch (error) {
            console.error('Failed to fetch user reports:', error);
            toast.error('Failed to load user reports.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchReports();
    }, [fetchReports]);

    useRefreshOnFocus(fetchReports);

    // Real-time updates handler
    useEffect(() => {
        const token = localStorage.getItem('adminToken');
        if (!token) return;

        const socket = io(import.meta.env.VITE_WEBSOCKET_URL || 'http://localhost:3013', {
            auth: { token }
        });

        socket.on('connect', () => {
            socket.emit('join_admin_dashboard');
        });

        socket.on('admin_dashboard_update', (event) => {
            if (event.type === 'REPORT_SUBMITTED' && event.report?.targetType === 'user') {
                toast.warning(`New user report received: ${event.report?.reason || 'Spam'}`);
                fetchReports(); // Refresh data smoothly
            }
        });

        return () => socket.disconnect();
    }, [fetchReports]);

    const handleAction = async (id, actionType, targetId) => {
        try {
            if (actionType === 'delete_report') {
                await contentService.updateReportStatus(id, 'dismissed');
                toast.success('Report Dismissed');
            } else if (actionType === 'ban_user') {
                await contentService.banUserAndHidePosts(targetId);
                toast.success('User has been banned and all posts have been hidden.');
                await contentService.updateReportStatus(id, 'resolved');
            } else if (actionType === 'temp_ban_user') {
                const daysStr = prompt('Enter number of days to ban this user:');
                const days = parseInt(daysStr, 10);
                if (isNaN(days) || days <= 0) {
                    toast.error('Invalid number of days.');
                    return;
                }
                await contentService.banUser(targetId, days);
                toast.success(`User banned for ${days} days.`);
                await contentService.updateReportStatus(id, 'resolved');
            }
            fetchReports();
        } catch (error) {
            toast.error('Action failed. The user or post might already be deleted.');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-bold tracking-tight text-foreground">Manage User Reports</h1>
                    <Button variant="outline" size="sm" onClick={fetchReports} disabled={loading}>
                        <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                </div>
                <div className="flex items-center text-sm text-muted-foreground">
                    <Link to="/" className="flex items-center hover:text-foreground transition-colors"><Home className="h-4 w-4 mr-1" />Home</Link>
                    <ChevronRight className="h-4 w-4 mx-1" />
                    <Link to="/reports" className="hover:text-foreground transition-colors">Reports</Link>
                    <ChevronRight className="h-4 w-4 mx-1" />
                    <span className="text-foreground">Manage User Reports</span>
                </div>
            </div>

            <Card className="bg-card border-border">
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg font-medium text-foreground">User Investigation Queue</CardTitle>
                    <Button variant="outline" className="h-8 px-4 text-xs font-semibold">All Pending</Button>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/50 border-border hover:bg-muted/50">
                                <TableHead className="w-[50px]"><input type="checkbox" className="rounded" /></TableHead>
                                <TableHead className="text-muted-foreground font-bold text-xs uppercase cursor-pointer">
                                    <div className="flex items-center gap-1">Report ID <ArrowUpDown className="h-3 w-3" /></div>
                                </TableHead>
                                <TableHead className="text-muted-foreground font-bold text-xs uppercase">Type / Reason</TableHead>
                                <TableHead className="text-muted-foreground font-bold text-xs uppercase">Targeted User ID</TableHead>
                                <TableHead className="text-muted-foreground font-bold text-xs uppercase cursor-pointer">
                                    <div className="flex items-center gap-1">Submitted At <ArrowUpDown className="h-3 w-3" /></div>
                                </TableHead>
                                <TableHead className="text-muted-foreground font-bold text-xs uppercase">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow><TableCell colSpan={6} className="h-24 text-center">Loading User Reports...</TableCell></TableRow>
                            ) : reports.length === 0 ? (
                                <TableRow><TableCell colSpan={6} className="h-24 text-center">No active user reports.</TableCell></TableRow>
                            ) : reports.map((report) => (
                                <TableRow key={report.id} className="border-border hover:bg-muted/50">
                                    <TableCell><input type="checkbox" className="rounded" /></TableCell>
                                    <TableCell className="text-muted-foreground text-xs">{report.id.substring(0,8)}...</TableCell>
                                    <TableCell className="text-foreground w-[200px] leading-snug font-medium">
                                        {report.type || report.reason || "Suspicious Activity"}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Avatar className="h-8 w-8 rounded-md bg-muted">
                                                <AvatarFallback>U</AvatarFallback>
                                            </Avatar>
                                            <span className="text-foreground text-sm font-medium" title={report.targetId}>
                                                {report.monitoredContent || report.targetId.substring(0,8)}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-muted-foreground text-xs">
                                        {report.createdAt ? new Date(report.createdAt).toLocaleDateString() : 'Recent'}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-col gap-1 w-[120px]">
                                            <Button size="sm" onClick={() => handleAction(report.id, 'delete_report', report.targetId)} className="h-6 w-full bg-green-500/10 text-green-500 hover:bg-green-500/20 text-[10px] font-semibold rounded-sm p-0">Dismiss Report</Button>
                                            <Button size="sm" onClick={() => handleAction(report.id, 'ban_user', report.targetId)} className="h-6 w-full bg-pink-500/10 text-pink-500 hover:bg-pink-500/20 text-[10px] font-semibold rounded-sm p-0">Ban Target User</Button>
                                            <Button size="sm" onClick={() => handleAction(report.id, 'temp_ban_user', report.targetId)} className="h-6 w-full bg-orange-500/10 text-orange-500 hover:bg-orange-500/20 text-[10px] font-semibold rounded-sm p-0">Temp Ban</Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
