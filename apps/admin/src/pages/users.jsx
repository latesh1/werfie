import { useState, useEffect, useCallback, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { io } from 'socket.io-client';
import { toast } from 'sonner';
import * as userService from '@/services/userService';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { MoreHorizontal, Shield, Ban, CheckCircle, Search, Eye, Trash2, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export default function UsersPage() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [selectedUser, setSelectedUser] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [limit, setLimit] = useState(10);
    const [totalUsers, setTotalUsers] = useState(0);

    const [showAllUsers, setShowAllUsers] = useState(false);
    const [allUsers, setAllUsers] = useState([]);
    const [allUsersLoading, setAllUsersLoading] = useState(false);

    const fetchUsers = useCallback(async () => {
        if (showAllUsers) return;
        setLoading(true);
        try {
            const data = await userService.getUsers(currentPage, limit, search);
            const rawData = data?.data ?? data;
            const usersList = rawData?.users ?? [];
            const pagination = rawData?.pagination;
            
            if (pagination) {
                setTotalPages(pagination.totalPages || 1);
                setTotalUsers(pagination.totalUsers || 0);
            }
            
            setUsers(usersList);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, [search, currentPage, limit, showAllUsers]);

    const loadAllUsers = useCallback(async () => {
        setShowAllUsers(true);
        setAllUsersLoading(true);
        try {
            const meta = await userService.getUsers(1, 1, search);
            const rawMeta = meta?.data ?? meta;
            const total = rawMeta?.pagination?.totalUsers ?? 0;

            if (!total) {
                setAllUsers([]);
                setTotalUsers(0);
                setTotalPages(1);
                setShowAllUsers(false);
                return;
            }

            const data = await userService.getUsers(1, total, search);
            const rawData = data?.data ?? data;
            const usersList = rawData?.users ?? [];
            const pagination = rawData?.pagination;

            setAllUsers(usersList);
            setTotalUsers(pagination?.totalUsers ?? total);
            setTotalPages(1);
            setCurrentPage(1);
            setShowAllUsers(true);
        } catch (error) {
            console.error(error);
            toast.error('Failed to load all users');
            setShowAllUsers(false);
        } finally {
            setAllUsersLoading(false);
        }
    }, [search]);

    useEffect(() => {
        setCurrentPage(1);
        setShowAllUsers(false);
    }, [search]);

    useEffect(() => {
        const timer = setTimeout(fetchUsers, 300);
        return () => clearTimeout(timer);
    }, [fetchUsers, limit]);

    const refresh = useCallback(() => {
        if (showAllUsers) {
            loadAllUsers();
        } else {
            fetchUsers();
        }
    }, [showAllUsers, loadAllUsers, fetchUsers]);

    useRefreshOnFocus(refresh);

    // Real-time Activity Tracking
    useEffect(() => {
        const token = localStorage.getItem('adminToken');
        if (!token) return;

        const socket = io('http://localhost:3013', {
            auth: { token }
        });

        socket.on('connect', () => {
            console.log('Users panel connected to real-time events');
            socket.emit('join_admin_dashboard');
        });

        socket.on('admin_dashboard_update', (event) => {
            if (event.type === 'USER_REGISTERED') {
                const name = event.user?.name || event.user?.email || 'A user';
                toast.success(`New User Registration: ${name}`);
                
                // Refresh list if on first page
                setCurrentPage(prev => {
                    if (prev === 1) {
                        if (showAllUsers) {
                            loadAllUsers();
                        } else {
                            fetchUsers();
                        }
                    }
                    return prev;
                });
            }
        });

        return () => {
            socket.disconnect();
        };
    }, [fetchUsers, loadAllUsers, showAllUsers]);

    const handleAction = async (userId, action, value) => {
        try {
            if (action === 'status') {
               await userService.updateUserStatus(userId, value);
            } else if (action === 'role') {
               await userService.updateUserRole(userId, value);
            } else if (action === 'delete') {
               if (!confirm('Are you sure you want to delete this user?')) return;
               await userService.deleteUser(userId);
            } else if (action === 'verify') {
                await userService.updateUserVerification(userId, value);
            }
            
            // Refresh list
            if (showAllUsers) {
                loadAllUsers();
            } else {
                fetchUsers();
            }
        } catch (error) {
            console.error('Action failed:', error);
            alert('Failed to update user');
        }
    };

    const openProfile = (user) => {
        setSelectedUser(user);
        setIsModalOpen(true);
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'ACTIVE': return <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-sm shadow-emerald-500/10">Active</Badge>;
            case 'SUSPENDED': return <Badge className="bg-orange-500/10 text-orange-400 border border-orange-500/20 shadow-sm shadow-orange-500/10">Suspended</Badge>;
            case 'DELETED': return <Badge className="bg-red-500/10 text-red-500 border border-red-500/20 shadow-sm shadow-red-500/10">Deleted</Badge>;
            default: return <Badge variant="secondary" className="bg-muted/30">{status}</Badge>;
        }
    };

    const getRoleBadge = (role) => {
        switch (role) {
            case 'SUPER_ADMIN': return <Badge className="bg-purple-500/10 text-purple-400 border border-purple-500/20 font-bold tracking-wide shadow-sm shadow-purple-500/10">Super Admin</Badge>;
            case 'ADMIN': return <Badge className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-bold tracking-wide shadow-sm shadow-indigo-500/10">Admin</Badge>;
            case 'MODERATOR': return <Badge className="bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium shadow-sm shadow-blue-500/10">Moderator</Badge>;
            default: return <Badge className="bg-zinc-500/10 text-zinc-400 border border-zinc-500/20 shadow-sm font-normal">User</Badge>;
        }
    };

    function UsersVirtualizedList({ usersList }) {
        const parentRef = useRef(null);

        const rowVirtualizer = useVirtualizer({
            count: usersList.length,
            getScrollElement: () => parentRef.current,
            estimateSize: () => 112,
            overscan: 6,
        });

        const virtualItems = rowVirtualizer.getVirtualItems();

        return (
            <div className="relative z-10">
                <div className="sticky top-0 z-10 bg-muted/20 backdrop-blur">
                    <div className="grid grid-cols-[280px_220px_170px_160px_120px_230px_1fr] px-4 py-3 text-xs font-semibold text-foreground/80 tracking-wide border-b border-border/10">
                        <div>Identity</div>
                        <div>Account</div>
                        <div>Access Role</div>
                        <div>Status</div>
                        <div className="text-center">Verified</div>
                        <div>Onboarded</div>
                        <div className="text-right">Control</div>
                    </div>
                </div>

                <div ref={parentRef} className="h-[75vh] overflow-auto">
                    <div
                        style={{
                            height: `${rowVirtualizer.getTotalSize()}px`,
                            position: 'relative',
                            width: '100%',
                        }}
                    >
                        {virtualItems.map((virtualRow) => {
                            const user = usersList[virtualRow.index];

                            return (
                                <div
                                    key={user.id}
                                    style={{
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        width: '100%',
                                        transform: `translateY(${virtualRow.start}px)`,
                                    }}
                                >
                                    <div className="grid grid-cols-[280px_220px_170px_160px_120px_230px_1fr] items-center px-4 py-3 border-b border-border/5 hover:bg-white/5 transition-colors">
                                        <div className="font-medium">
                                            <div className="flex items-center gap-3">
                                                <Avatar className="h-10 w-10 border border-white/10 shadow-md transition-transform hover:scale-105">
                                                    <AvatarImage src={user.profile?.avatar} />
                                                    <AvatarFallback className="bg-indigo-500/20 text-indigo-400 font-bold">
                                                        {user.profile?.name?.charAt(0) || user.email.charAt(0)}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="flex flex-col min-w-0">
                                                    <span className="font-bold text-foreground/90 tracking-tight truncate">{user.profile?.name || 'Unknown'}</span>
                                                    <span className="text-xs font-medium text-muted-foreground/70 truncate">
                                                        @{user.profile?.handle || user.email.split('@')[0]}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="text-sm text-foreground/80 truncate">{user.email}</div>
                                        <div>{getRoleBadge(user.role)}</div>
                                        <div>{getStatusBadge(user.status)}</div>

                                        <div className="text-center">
                                            {user.isVerified ? (
                                                <div className="flex justify-center transition-transform hover:scale-125 hover:rotate-6">
                                                    <svg className="w-5 h-5 text-blue-400 drop-shadow-[0_0_8px_rgba(96,165,250,0.8)]" fill="currentColor" viewBox="0 0 24 24">
                                                        <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm-1.9 14.7L6 12.6l1.5-1.5 2.6 2.6 6.4-6.4 1.5 1.5-7.9 7.9z" />
                                                    </svg>
                                                </div>
                                            ) : (
                                                <div className="flex justify-center">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/30"></span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="text-sm font-medium text-foreground/70 truncate">
                                            {new Date(user.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                                        </div>

                                        <div className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0 border border-transparent hover:border-white/10 hover:bg-white/5 data-[state=open]:bg-white/10">
                                                        <span className="sr-only">Open menu</span>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="glass-card border-white/10 shadow-2xl rounded-xl w-56 animate-in fade-in zoom-in-95 data-[side=bottom]:slide-in-from-top-2">
                                                    <DropdownMenuLabel className="font-bold text-xs uppercase text-muted-foreground tracking-widest pl-3">Identity Actions</DropdownMenuLabel>
                                                    <DropdownMenuItem onClick={() => openProfile(user)} className="cursor-pointer focus:bg-white/5 pl-3">
                                                        <Eye className="mr-2 h-4 w-4 text-indigo-400" /> Inspect Profile
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator className="bg-white/10" />

                                                    <DropdownMenuLabel className="font-bold text-xs uppercase text-muted-foreground tracking-widest pl-3">Trust & Safety</DropdownMenuLabel>
                                                    {user.isVerified ? (
                                                        <DropdownMenuItem onClick={() => handleAction(user.id, 'verify', false)} className="cursor-pointer focus:bg-red-500/10 focus:text-red-500 pl-3">
                                                            <Shield className="mr-2 h-4 w-4" /> Revoke Verification
                                                        </DropdownMenuItem>
                                                    ) : (
                                                        <DropdownMenuItem onClick={() => handleAction(user.id, 'verify', true)} className="cursor-pointer focus:bg-blue-500/10 focus:text-blue-500 pl-3">
                                                            <CheckCircle className="mr-2 h-4 w-4" /> Verify User
                                                        </DropdownMenuItem>
                                                    )}

                                                    <DropdownMenuSeparator className="bg-white/10" />

                                                    <DropdownMenuLabel className="font-bold text-xs uppercase text-muted-foreground tracking-widest pl-3">Access Status</DropdownMenuLabel>
                                                    {user.status !== 'ACTIVE' && (
                                                        <DropdownMenuItem onClick={() => handleAction(user.id, 'status', 'ACTIVE')} className="cursor-pointer focus:bg-emerald-500/10 focus:text-emerald-500 pl-3">
                                                            <CheckCircle className="mr-2 h-4 w-4" /> Reactivate Account
                                                        </DropdownMenuItem>
                                                    )}
                                                    {user.status !== 'SUSPENDED' && (
                                                        <DropdownMenuItem onClick={() => handleAction(user.id, 'status', 'SUSPENDED')} className="cursor-pointer focus:bg-orange-500/10 focus:text-orange-500 pl-3">
                                                            <Ban className="mr-2 h-4 w-4" /> Suspend Account
                                                        </DropdownMenuItem>
                                                    )}

                                                    <DropdownMenuSeparator className="bg-white/10" />
                                                    <DropdownMenuLabel className="font-bold text-xs uppercase text-muted-foreground tracking-widest pl-3">Privileges</DropdownMenuLabel>
                                                    <DropdownMenuItem onClick={() => handleAction(user.id, 'role', 'USER')} className="cursor-pointer focus:bg-white/10 pl-3">
                                                        Assign Standard User
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleAction(user.id, 'role', 'MODERATOR')} className="cursor-pointer focus:bg-white/10 pl-3">
                                                        Assign Moderator
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleAction(user.id, 'role', 'ADMIN')} className="cursor-pointer focus:bg-white/10 pl-3">
                                                        Assign Administrator
                                                    </DropdownMenuItem>

                                                    <DropdownMenuSeparator className="bg-white/10" />
                                                    <DropdownMenuItem
                                                        onClick={() => handleAction(user.id, 'delete')}
                                                        className="cursor-pointer focus:bg-red-500/20 text-red-500 focus:text-red-500 font-bold pl-3"
                                                    >
                                                        <Trash2 className="mr-2 h-4 w-4" /> Terminate Account
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500 pb-10">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400">
                        User Management
                    </h1>
                    <p className="text-muted-foreground mt-1 text-sm">Targeted control and moderation over your entire user base.</p>
                </div>
                <div className="flex items-center gap-3">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={showAllUsers ? loadAllUsers : fetchUsers}
                        disabled={showAllUsers ? allUsersLoading : loading}
                        className="glass-card border-white/10 hover:bg-white/10 transition-all"
                    >
                        <RefreshCw className={`h-4 w-4 mr-2 ${showAllUsers ? (allUsersLoading ? 'animate-spin text-blue-400' : 'text-blue-500') : (loading ? 'animate-spin text-blue-400' : 'text-blue-500')}`} />
                        Refresh Data
                    </Button>
                    <Button
                        variant="default"
                        size="sm"
                        onClick={() => {
                            loadAllUsers();
                        }}
                        disabled={allUsersLoading}
                        className="bg-white/10 hover:bg-white/15"
                    >
                        {allUsersLoading ? 'Loading All...' : showAllUsers ? 'Reload All' : 'Show All'}
                    </Button>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 glass-card p-4 rounded-xl border border-white/10 shadow-lg relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-500/5 z-0"></div>
                <div className="relative z-10 w-full sm:max-w-md">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground/70" />
                    <Input
                        placeholder="Search by name, handle, or email..."
                        className="pl-10 bg-background/50 border-white/10 focus-visible:ring-indigo-500/50 focus-visible:border-indigo-500 transition-all h-10 w-full"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="relative z-10 flex gap-2 w-full sm:w-auto">
                    <Badge variant="outline" className="border-indigo-500/30 text-indigo-400 bg-indigo-500/10 px-3 py-1.5 cursor-pointer hover:bg-indigo-500/20 transition-colors">
                        All Users <span className="ml-2 font-bold text-indigo-300">{totalUsers}</span>
                    </Badge>
                </div>
            </div>

            <div className="rounded-xl glass-card border flex-1 border-white/10 shadow-2xl overflow-hidden relative">
                <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent z-0 pointer-events-none"></div>
                {showAllUsers ? (
                    allUsersLoading ? (
                        <div className="relative z-10 h-[75vh] flex items-center justify-center">
                            <div className="flex flex-col items-center justify-center text-muted-foreground">
                                <RefreshCw className="h-8 w-8 animate-spin text-indigo-500 mb-4 opacity-75" />
                                <p>Loading all users...</p>
                            </div>
                        </div>
                    ) : allUsers.length === 0 ? (
                        <div className="relative z-10 h-[75vh] flex items-center justify-center">
                            <div className="flex flex-col items-center justify-center text-muted-foreground/70 text-center px-6">
                                <Shield className="h-10 w-10 mb-3 text-muted-foreground/30" />
                                No user identities matched your query.
                            </div>
                        </div>
                    ) : (
                        <UsersVirtualizedList usersList={allUsers} />
                    )
                ) : (
                <Table className="relative z-10">
                    <TableHeader className="bg-muted/30 hover:bg-muted/30">
                        <TableRow className="border-b border-border/10">
                            <TableHead className="font-semibold text-foreground/80 tracking-wide">Identity</TableHead>
                            <TableHead className="font-semibold text-foreground/80 tracking-wide">Account</TableHead>
                            <TableHead className="font-semibold text-foreground/80 tracking-wide">Access Role</TableHead>
                            <TableHead className="font-semibold text-foreground/80 tracking-wide">Status</TableHead>
                            <TableHead className="font-semibold text-foreground/80 tracking-wide text-center">Verified</TableHead>
                            <TableHead className="font-semibold text-foreground/80 tracking-wide">Onboarded</TableHead>
                            <TableHead className="text-right font-semibold text-foreground/80 tracking-wide">Control</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={7} className="h-48 text-center">
                                    <div className="flex flex-col items-center justify-center text-muted-foreground">
                                        <RefreshCw className="h-8 w-8 animate-spin text-indigo-500 mb-4 opacity-75" />
                                        <p>Synchronizing with database...</p>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : users.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="h-48 text-center text-muted-foreground">
                                    <Shield className="h-10 w-10 mx-auto text-muted-foreground/30 mb-3" />
                                    No user identities matched your query.
                                </TableCell>
                            </TableRow>
                        ) : (
                            users.map((user) => (
                                <TableRow key={user.id} className="group border-b border-border/5 hover:bg-white/5 transition-colors cursor-default">
                                    <TableCell className="font-medium p-4">
                                        <div className="flex items-center gap-3">
                                            <Avatar className="h-10 w-10 border border-white/10 shadow-md transition-transform group-hover:scale-105">
                                                <AvatarImage src={user.profile?.avatar} />
                                                <AvatarFallback className="bg-indigo-500/20 text-indigo-400 font-bold">
                                                    {user.profile?.name?.charAt(0) || user.email.charAt(0)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="flex flex-col">
                                                <span className="font-bold text-foreground/90 tracking-tight group-hover:text-indigo-400 transition-colors">{user.profile?.name || 'Unknown'}</span>
                                                <span className="text-xs font-medium text-muted-foreground/70">@{user.profile?.handle || user.email.split('@')[0]}</span>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-sm text-foreground/80">{user.email}</TableCell>
                                    <TableCell>{getRoleBadge(user.role)}</TableCell>
                                    <TableCell>{getStatusBadge(user.status)}</TableCell>
                                    <TableCell className="text-center">
                                        {user.isVerified ? (
                                            <div className="flex justify-center transition-transform hover:scale-125 hover:rotate-6">
                                                <svg className="w-5 h-5 text-blue-400 drop-shadow-[0_0_8px_rgba(96,165,250,0.8)]" fill="currentColor" viewBox="0 0 24 24">
                                                    <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm-1.9 14.7L6 12.6l1.5-1.5 2.6 2.6 6.4-6.4 1.5 1.5-7.9 7.9z" />
                                                </svg>
                                            </div>
                                        ) : (
                                            <div className="flex justify-center">
                                                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/30"></span>
                                            </div>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-sm font-medium text-foreground/70">{new Date(user.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0 border border-transparent hover:border-white/10 hover:bg-white/5 data-[state=open]:bg-white/10">
                                                    <span className="sr-only">Open menu</span>
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="glass-card border-white/10 shadow-2xl rounded-xl w-56 animate-in fade-in zoom-in-95 data-[side=bottom]:slide-in-from-top-2">
                                                <DropdownMenuLabel className="font-bold text-xs uppercase text-muted-foreground tracking-widest pl-3">Identity Actions</DropdownMenuLabel>
                                                <DropdownMenuItem onClick={() => openProfile(user)} className="cursor-pointer focus:bg-white/5 pl-3">
                                                    <Eye className="mr-2 h-4 w-4 text-indigo-400" /> Inspect Profile
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator className="bg-white/10" />
                                                
                                                <DropdownMenuLabel className="font-bold text-xs uppercase text-muted-foreground tracking-widest pl-3">Trust & Safety</DropdownMenuLabel>
                                                {user.isVerified ? (
                                                    <DropdownMenuItem onClick={() => handleAction(user.id, 'verify', false)} className="cursor-pointer focus:bg-red-500/10 focus:text-red-500 pl-3">
                                                        <Shield className="mr-2 h-4 w-4" /> Revoke Verification
                                                    </DropdownMenuItem>
                                                ) : (
                                                    <DropdownMenuItem onClick={() => handleAction(user.id, 'verify', true)} className="cursor-pointer focus:bg-blue-500/10 focus:text-blue-500 pl-3">
                                                        <CheckCircle className="mr-2 h-4 w-4" /> Verify User
                                                    </DropdownMenuItem>
                                                )}

                                                <DropdownMenuSeparator className="bg-white/10" />
                                                
                                                <DropdownMenuLabel className="font-bold text-xs uppercase text-muted-foreground tracking-widest pl-3">Access Status</DropdownMenuLabel>
                                                {user.status !== 'ACTIVE' && (
                                                    <DropdownMenuItem onClick={() => handleAction(user.id, 'status', 'ACTIVE')} className="cursor-pointer focus:bg-emerald-500/10 focus:text-emerald-500 pl-3">
                                                        <CheckCircle className="mr-2 h-4 w-4" /> Reactivate Account
                                                    </DropdownMenuItem>
                                                )}
                                                {user.status !== 'SUSPENDED' && (
                                                    <DropdownMenuItem onClick={() => handleAction(user.id, 'status', 'SUSPENDED')} className="cursor-pointer focus:bg-orange-500/10 focus:text-orange-500 pl-3">
                                                        <Ban className="mr-2 h-4 w-4" /> Suspend Account
                                                    </DropdownMenuItem>
                                                )}
                                                
                                                <DropdownMenuSeparator className="bg-white/10" />
                                                <DropdownMenuLabel className="font-bold text-xs uppercase text-muted-foreground tracking-widest pl-3">Privileges</DropdownMenuLabel>
                                                <DropdownMenuItem onClick={() => handleAction(user.id, 'role', 'USER')} className="cursor-pointer focus:bg-white/10 pl-3">
                                                    Assign Standard User
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleAction(user.id, 'role', 'MODERATOR')} className="cursor-pointer focus:bg-white/10 pl-3">
                                                    Assign Moderator
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleAction(user.id, 'role', 'ADMIN')} className="cursor-pointer focus:bg-white/10 pl-3">
                                                    Assign Administrator
                                                </DropdownMenuItem>

                                                <DropdownMenuSeparator className="bg-white/10" />
                                                <DropdownMenuItem 
                                                    onClick={() => handleAction(user.id, 'delete')} 
                                                    className="cursor-pointer focus:bg-red-500/20 text-red-500 focus:text-red-500 font-bold pl-3"
                                                >
                                                    <Trash2 className="mr-2 h-4 w-4" /> Terminate Account
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
                )}
            </div>

            {/* Pagination Controls */}
            {!showAllUsers && !loading && totalPages > 0 && (
                <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-white/10 glass-card rounded-xl shadow-lg mt-6 gap-4">
                    <div className="flex flex-col sm:flex-row items-center gap-4 text-sm text-muted-foreground font-medium w-full sm:w-auto">
                        <div className="bg-white/5 py-1.5 px-3 rounded-md border border-white/10">
                            Page <span className="font-bold text-foreground mx-1">{currentPage}</span> of <span className="font-bold text-foreground mx-1">{totalPages}</span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                            <span>Show:</span>
                            <select 
                                className="bg-background border border-border rounded px-2 py-1 text-xs focus:ring-1 focus:ring-primary outline-none"
                                value={limit}
                                onChange={(e) => {
                                    setLimit(parseInt(e.target.value));
                                    setCurrentPage(1);
                                }}
                            >
                                <option value="10">10</option>
                                <option value="25">25</option>
                                <option value="50">50</option>
                                <option value="100">100</option>
                            </select>
                        </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                            disabled={currentPage === 1}
                        >
                            <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                        </Button>
                        
                        {/* Page Numbers */}
                        <div className="hidden md:flex items-center space-x-1">
                            {[...Array(Math.min(5, totalPages))].map((_, i) => {
                                let pageNum;
                                if (totalPages <= 5) pageNum = i + 1;
                                else if (currentPage <= 3) pageNum = i + 1;
                                else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                                else pageNum = currentPage - 2 + i;
                                
                                return (
                                    <Button
                                        key={pageNum}
                                        variant={currentPage === pageNum ? "default" : "outline"}
                                        size="sm"
                                        className="w-9"
                                        onClick={() => setCurrentPage(pageNum)}
                                    >
                                        {pageNum}
                                    </Button>
                                );
                            })}
                        </div>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                            disabled={currentPage === totalPages}
                        >
                            Next <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                    </div>
                </div>
            )}

            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>User Profile</DialogTitle>
                        <DialogDescription>
                            Detailed view of the user's account.
                        </DialogDescription>
                    </DialogHeader>
                    {selectedUser && (
                        <div className="grid gap-4 py-4">
                            <div className="flex flex-col items-center gap-2 mb-4">
                                <Avatar className="h-20 w-20">
                                    <AvatarImage src={selectedUser.profile?.avatar} />
                                    <AvatarFallback className="text-2xl">{selectedUser.profile?.name?.charAt(0) || selectedUser.email.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <h3 className="text-xl font-bold">{selectedUser.profile?.name || 'Unknown'}</h3>
                                <p className="text-sm text-muted-foreground">@{selectedUser.profile?.handle || selectedUser.email}</p>
                                <div className="flex gap-2 mt-2">
                                    {getRoleBadge(selectedUser.role)}
                                    {getStatusBadge(selectedUser.status)}
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <span className="font-semibold">Email:</span>
                                    <p className="text-muted-foreground">{selectedUser.email}</p>
                                </div>
                                <div>
                                    <span className="font-semibold">Joined:</span>
                                    <p className="text-muted-foreground">{new Date(selectedUser.createdAt).toLocaleDateString()}</p>
                                </div>
                                <div>
                                    <span className="font-semibold">Verified:</span>
                                    <p className="text-muted-foreground">{selectedUser.isVerified ? 'Yes' : 'No'}</p>
                                </div>
                                <div>
                                    <span className="font-semibold">User ID:</span>
                                    <p className="text-muted-foreground truncate" title={selectedUser.id}>{selectedUser.id}</p>
                                </div>
                            </div>
                        </div>
                    )}
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsModalOpen(false)}>Close</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
