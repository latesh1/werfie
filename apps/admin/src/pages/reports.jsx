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
import { MoreHorizontal, AlertCircle, CheckCircle, ArrowUpRight, RefreshCw } from 'lucide-react';

export default function ReportsPage() {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchReports = useCallback(async () => {
        setLoading(true);
        try {
            const data = await contentService.getReports();
            setReports(Array.isArray(data) ? data : data?.data ?? []);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchReports();
    }, [fetchReports]);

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
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold tracking-tight">Reports & Abuse</h1>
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
                            <TableHead>Reporter</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={6} className="h-24 text-center">Loading...</TableCell></TableRow>
                        ) : reports.length === 0 ? (
                            <TableRow><TableCell colSpan={6} className="h-24 text-center">No reports found.</TableCell></TableRow>
                        ) : (
                            reports.map((report) => (
                                <TableRow key={report.id}>
                                    <TableCell className="font-medium">{report.type}</TableCell>
                                    <TableCell>
                                        <span className="capitalize">{report.targetType}</span> #{report.targetId}
                                    </TableCell>
                                    <TableCell>{report.reporter}</TableCell>
                                    <TableCell>{getStatusBadge(report.status)}</TableCell>
                                    <TableCell>{report.date}</TableCell>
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
