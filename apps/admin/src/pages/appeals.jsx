import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ShieldAlert, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import * as contentService from '@/services/contentService';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';

export default function AppealsPage() {
    const [appeals, setAppeals] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchAppeals = useCallback(async () => {
        setLoading(true);
        try {
            const data = await contentService.getAppeals();
            setAppeals(Array.isArray(data) ? data : data?.data ?? []);
        } catch (error) {
            console.error('Failed to fetch appeals:', error);
            toast.error('Failed to fetch processing appeals queue.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAppeals();
    }, [fetchAppeals]);

    useRefreshOnFocus(fetchAppeals);

    const handleAction = async (id, action) => {
        const targetStatus = action === 'approve' ? 'Approved' : 'Rejected';
        try {
            await contentService.updateAppealStatus(id, targetStatus);
            toast.success(`Appeal ${targetStatus.toLowerCase()}!`);
            fetchAppeals();
        } catch (error) {
            toast.error(`Failed to ${action} the appeal. Ensure server is connected.`);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-foreground">Appeals Management</h1>
                <p className="text-muted-foreground mt-1">Review and manage user appeals regarding moderation actions.</p>
            </div>

            <Card className="bg-card border-border shadow-sm">
                <CardHeader>
                    <CardTitle>Recent Appeals</CardTitle>
                    <CardDescription className="text-muted-foreground">List of all pending and processed appeals.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow className="border-border hover:bg-transparent">
                                <TableHead className="text-muted-foreground">User</TableHead>
                                <TableHead className="text-muted-foreground">Type</TableHead>
                                <TableHead className="text-muted-foreground">Reason</TableHead>
                                <TableHead className="text-muted-foreground">Date</TableHead>
                                <TableHead className="text-muted-foreground">Status</TableHead>
                                <TableHead className="text-right text-muted-foreground">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">Loading Appeals...</TableCell>
                                </TableRow>
                            ) : appeals.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No appeals pending at this moment.</TableCell>
                                </TableRow>
                            ) : appeals.map((appeal) => (
                                <TableRow key={appeal.id} className="border-border hover:bg-muted/50">
                                    <TableCell className="font-medium text-foreground">{appeal.user?.handle || appeal.user || 'Unknown User'}</TableCell>
                                    <TableCell className="text-foreground">{appeal.type || 'Moderation Action'}</TableCell>
                                    <TableCell className="text-muted-foreground">{appeal.reason}</TableCell>
                                    <TableCell className="text-muted-foreground">{appeal.createdAt ? new Date(appeal.createdAt).toLocaleDateString() : appeal.date || 'Recent'}</TableCell>
                                    <TableCell>
                                        <Badge
                                            className={`
                                                ${appeal.status === 'Approved' ? 'bg-green-500/10 text-green-500 hover:bg-green-500/20' : ''}
                                                ${appeal.status === 'Rejected' ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' : ''}
                                                ${(appeal.status === 'Pending' || !appeal.status) ? 'bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20' : ''}
                                                border-none
                                            `}
                                        >
                                            {appeal.status || 'Pending'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {(appeal.status === 'Pending' || !appeal.status) && (
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="h-8 w-8 p-0 text-green-500 hover:text-green-400 hover:bg-green-500/10"
                                                    onClick={() => handleAction(appeal.id, 'approve')}
                                                >
                                                    <CheckCircle className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="h-8 w-8 p-0 text-red-500 hover:text-red-400 hover:bg-red-500/10"
                                                    onClick={() => handleAction(appeal.id, 'reject')}
                                                >
                                                    <XCircle className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        )}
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
