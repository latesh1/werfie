import { useState, useEffect, useCallback } from 'react';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { communityService } from '@/services/communityService';
import {
    Search, Plus, Trash2, Loader2, Users, AlertCircle,
    ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight
} from 'lucide-react';

export default function CommunitiesPage() {
    const [communities, setCommunities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [searchInput, setSearchInput] = useState('');

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalCommunities, setTotalCommunities] = useState(0);
    const [totalPages, setTotalPages] = useState(1);

    // Create modal state
    const [showCreate, setShowCreate] = useState(false);
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState('');
    const [form, setForm] = useState({ name: '', description: '', avatar: '' });
    const [formErrors, setFormErrors] = useState({});

    // Delete state
    const [deletingId, setDeletingId] = useState(null);

    // Toast
    const [toast, setToast] = useState(null);

    const showToast = (msg, type = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3500);
    };

    const fetchCommunities = useCallback(async (page = currentPage, limit = pageSize, searchTerm = search) => {
        setLoading(true);
        try {
            const data = await communityService.getCommunities(page, limit, searchTerm);
            setCommunities(data?.communities || []);
            if (data?.pagination) {
                setTotalCommunities(data.pagination.total || 0);
                setTotalPages(data.pagination.totalPages || 1);
            }
        } catch (err) {
            console.error(err);
            showToast('Failed to load communities', 'error');
        } finally {
            setLoading(false);
        }
    }, [currentPage, pageSize, search]);

    useEffect(() => {
        fetchCommunities(currentPage, pageSize, search);
    }, [currentPage, pageSize, search]);

    // Debounce search — reset to page 1 on new search
    useEffect(() => {
        const timer = setTimeout(() => {
            setCurrentPage(1);
            setSearch(searchInput);
        }, 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const handlePageSizeChange = (e) => {
        setPageSize(Number(e.target.value));
        setCurrentPage(1);
    };

    const goToPage = (page) => {
        if (page < 1 || page > totalPages) return;
        setCurrentPage(page);
    };

    const getPageNumbers = () => {
        const pages = [];
        const maxVisible = 5;
        let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
        let end = Math.min(totalPages, start + maxVisible - 1);
        if (end - start + 1 < maxVisible) start = Math.max(1, end - maxVisible + 1);
        for (let i = start; i <= end; i++) pages.push(i);
        return pages;
    };

    const validateForm = () => {
        const errors = {};
        if (!form.name.trim()) errors.name = 'Name is required';
        else if (form.name.trim().length < 3) errors.name = 'Name must be at least 3 characters';
        if (!form.description.trim()) errors.description = 'Description is required';
        else if (form.description.trim().length < 10) errors.description = 'Description must be at least 10 characters';
        if (form.avatar.trim() && !/^https?:\/\/.+/.test(form.avatar.trim())) {
            errors.avatar = 'Avatar must be a valid URL (http/https)';
        }
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!validateForm()) return;

        setCreating(true);
        setCreateError('');
        try {
            await communityService.createCommunity({
                name: form.name.trim(),
                description: form.description.trim(),
                avatar: form.avatar.trim() || undefined
            });
            showToast(`Community "${form.name}" created successfully!`);
            setShowCreate(false);
            setForm({ name: '', description: '', avatar: '' });
            setFormErrors({});
            fetchCommunities(currentPage, pageSize, search);
        } catch (err) {
            const msg = err?.response?.data?.message || 'Failed to create community';
            setCreateError(msg);
        } finally {
            setCreating(false);
        }
    };

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Delete community "${name}"? This cannot be undone.`)) return;
        setDeletingId(id);
        try {
            await communityService.deleteCommunity(id);
            showToast(`Community "${name}" deleted`);
            fetchCommunities(currentPage, pageSize, search);
        } catch (err) {
            showToast('Failed to delete community', 'error');
        } finally {
            setDeletingId(null);
        }
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '—';
        return new Date(dateStr).toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: '2-digit'
        });
    };

    const getMemberCount = (community) => {
        const real = community?._count?.members;
        if (typeof real === 'number') return real.toLocaleString();
        if (community.membersCount) return community.membersCount;
        return '0';
    };

    const openCreate = () => {
        setForm({ name: '', description: '', avatar: '' });
        setFormErrors({});
        setCreateError('');
        setShowCreate(true);
    };

    const startIndex = (currentPage - 1) * pageSize + 1;
    const endIndex = Math.min(currentPage * pageSize, totalCommunities);

    return (
        <div className="space-y-6">
            {/* Toast */}
            {toast && (
                <div
                    className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl text-sm font-medium transition-all duration-300 ${
                        toast.type === 'error'
                            ? 'bg-red-500/90 text-white border border-red-400'
                            : 'bg-emerald-500/90 text-white border border-emerald-400'
                    }`}
                >
                    {toast.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <Users className="w-4 h-4 shrink-0" />}
                    {toast.msg}
                </div>
            )}

            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Communities</h1>
                    <p className="text-muted-foreground text-sm mt-1">
                        {loading ? 'Loading…' : `${totalCommunities} total communit${totalCommunities !== 1 ? 'ies' : 'y'}`}
                    </p>
                </div>
                <Button onClick={openCreate} className="gap-2">
                    <Plus className="w-4 h-4" />
                    Create Community
                </Button>
            </div>

            {/* Search + Page Size Row */}
            <div className="flex items-center justify-between gap-4">
                <div className="relative max-w-sm flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        placeholder="Search communities…"
                        className="pl-9"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                    />
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground whitespace-nowrap">
                    <span>Show</span>
                    <select
                        value={pageSize}
                        onChange={handlePageSizeChange}
                        className="h-9 rounded-md border border-input bg-background px-2 py-1 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                    </select>
                    <span>per page</span>
                </div>
            </div>

            {/* Table */}
            <div className="rounded-xl glass-card overflow-hidden">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Community</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead>Members</TableHead>
                            <TableHead>Created</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-16">
                                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                                    <p className="text-muted-foreground text-sm mt-2">Loading communities…</p>
                                </TableCell>
                            </TableRow>
                        ) : communities.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-16">
                                    <Users className="w-10 h-10 mx-auto text-muted-foreground opacity-40 mb-3" />
                                    <p className="text-muted-foreground text-sm">
                                        {search ? `No communities matching "${search}"` : 'No communities yet. Create one!'}
                                    </p>
                                </TableCell>
                            </TableRow>
                        ) : (
                            communities.map((community) => (
                                <TableRow key={community.id}>
                                    <TableCell className="font-medium">
                                        <div className="flex items-center gap-3">
                                            <Avatar>
                                                {community.avatar && <AvatarImage src={community.avatar} alt={community.name} />}
                                                <AvatarFallback className="text-xs font-bold">
                                                    {community.name.substring(0, 2).toUpperCase()}
                                                </AvatarFallback>
                                            </Avatar>
                                            <span className="font-semibold">{community.name}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-muted-foreground text-sm max-w-[200px] truncate">
                                        {community.description}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1.5">
                                            <Users className="w-3.5 h-3.5 text-muted-foreground" />
                                            {getMemberCount(community)}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-sm">{formatDate(community.createdAt)}</TableCell>
                                    <TableCell>
                                        <Badge variant="default" className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                                            Active
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                            onClick={() => handleDelete(community.id, community.name)}
                                            disabled={deletingId === community.id}
                                        >
                                            {deletingId === community.id
                                                ? <Loader2 className="w-4 h-4 animate-spin" />
                                                : <Trash2 className="w-4 h-4" />
                                            }
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Pagination Controls */}
            {!loading && totalCommunities > 0 && (
                <div className="flex items-center justify-between px-1">
                    <p className="text-sm text-muted-foreground">
                        Showing <span className="font-medium text-foreground">{startIndex}–{endIndex}</span> of{' '}
                        <span className="font-medium text-foreground">{totalCommunities}</span> communities
                    </p>

                    <div className="flex items-center gap-1">
                        {/* First Page */}
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => goToPage(1)}
                            disabled={currentPage === 1}
                            title="First page"
                        >
                            <ChevronsLeft className="h-4 w-4" />
                        </Button>

                        {/* Previous Page */}
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => goToPage(currentPage - 1)}
                            disabled={currentPage === 1}
                            title="Previous page"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Button>

                        {/* Page Numbers */}
                        {getPageNumbers().map((page) => (
                            <Button
                                key={page}
                                variant={page === currentPage ? 'default' : 'outline'}
                                size="icon"
                                className="h-8 w-8 text-xs"
                                onClick={() => goToPage(page)}
                            >
                                {page}
                            </Button>
                        ))}

                        {/* Next Page */}
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => goToPage(currentPage + 1)}
                            disabled={currentPage === totalPages}
                            title="Next page"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </Button>

                        {/* Last Page */}
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => goToPage(totalPages)}
                            disabled={currentPage === totalPages}
                            title="Last page"
                        >
                            <ChevronsRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            )}

            {/* Create Community Modal */}
            <Dialog open={showCreate} onOpenChange={setShowCreate}>
                <DialogContent className="sm:max-w-[520px]">
                    <DialogHeader>
                        <DialogTitle className="text-xl flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
                                <Plus className="w-4 h-4 text-primary" />
                            </div>
                            Create Community
                        </DialogTitle>
                        <DialogDescription>
                            Fill in the details below to create a new community on Werfie.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCreate} className="space-y-5 mt-2">
                        {/* Name */}
                        <div className="space-y-1.5">
                            <Label htmlFor="comm-name">
                                Community Name <span className="text-red-400">*</span>
                            </Label>
                            <Input
                                id="comm-name"
                                placeholder="e.g. Tech Enthusiasts"
                                value={form.name}
                                onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
                                className={formErrors.name ? 'border-red-500 focus-visible:ring-red-500' : ''}
                                maxLength={80}
                                disabled={creating}
                            />
                            {formErrors.name && (
                                <p className="text-xs text-red-400 flex items-center gap-1">
                                    <AlertCircle className="w-3 h-3" /> {formErrors.name}
                                </p>
                            )}
                        </div>

                        {/* Description */}
                        <div className="space-y-1.5">
                            <Label htmlFor="comm-desc">
                                Description <span className="text-red-400">*</span>
                            </Label>
                            <textarea
                                id="comm-desc"
                                placeholder="What is this community about?"
                                value={form.description}
                                onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
                                className={`flex w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50 resize-none h-24 ${formErrors.description ? 'border-red-500 focus-visible:ring-red-500' : 'border-input focus-visible:ring-ring'}`}
                                maxLength={500}
                                disabled={creating}
                            />
                            <div className="flex items-center justify-between">
                                {formErrors.description ? (
                                    <p className="text-xs text-red-400 flex items-center gap-1">
                                        <AlertCircle className="w-3 h-3" /> {formErrors.description}
                                    </p>
                                ) : <span />}
                                <span className="text-xs text-muted-foreground">{form.description.length}/500</span>
                            </div>
                        </div>

                        {/* Avatar URL */}
                        <div className="space-y-1.5">
                            <Label htmlFor="comm-avatar">
                                Avatar URL <span className="text-muted-foreground text-xs">(optional)</span>
                            </Label>
                            <div className="flex items-center gap-3">
                                <Avatar className="shrink-0">
                                    {form.avatar && <AvatarImage src={form.avatar} />}
                                    <AvatarFallback className="text-xs">
                                        {form.name ? form.name.substring(0, 2).toUpperCase() : '??'}
                                    </AvatarFallback>
                                </Avatar>
                                <Input
                                    id="comm-avatar"
                                    placeholder="https://example.com/avatar.png"
                                    value={form.avatar}
                                    onChange={(e) => setForm(f => ({ ...f, avatar: e.target.value }))}
                                    className={formErrors.avatar ? 'border-red-500 focus-visible:ring-red-500' : ''}
                                    disabled={creating}
                                />
                            </div>
                            {formErrors.avatar && (
                                <p className="text-xs text-red-400 flex items-center gap-1">
                                    <AlertCircle className="w-3 h-3" /> {formErrors.avatar}
                                </p>
                            )}
                        </div>

                        {/* API Error */}
                        {createError && (
                            <div className="flex items-center gap-2 rounded-lg bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                {createError}
                            </div>
                        )}

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setShowCreate(false)}
                                disabled={creating}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={creating} className="gap-2 min-w-[130px]">
                                {creating ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Creating…
                                    </>
                                ) : (
                                    <>
                                        <Plus className="w-4 h-4" />
                                        Create Community
                                    </>
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
