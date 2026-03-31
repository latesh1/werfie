import { useEffect, useState, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { spaceService } from '@/services/spaceService';
import { getCurrentUser } from '@/services/authService';
import { Radio, Mic, MoreVertical, Trash2, Ban, Users, History, Calendar, CheckCircle2, AlertCircle, Plus, Clock, Search, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { format } from 'date-fns';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { motion, AnimatePresence } from 'framer-motion';

export default function SpacesPage() {
    const [spaces, setSpaces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('active'); // active, ended, scheduled
    const [isModalOpen, setIsModalOpen] = useState(false);

    const fetchSpaces = useCallback(async () => {
        setLoading(true);
        try {
            // Fetch all so we have counts
            const data = await spaceService.getAllSpaces('all');
            setSpaces(data || []);
        } catch (error) {
            console.error("Failed to fetch spaces", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchSpaces();
    }, [fetchSpaces]);

    useRefreshOnFocus(fetchSpaces);

    const filteredSpaces = useMemo(() => {
        return spaces.filter(s => {
            if (activeTab === 'active') return s.status === 'active' || s.status === 'live';
            if (activeTab === 'ended') return s.status === 'ended' || s.status === 'finished';
            return s.status === activeTab;
        });
    }, [spaces, activeTab]);

    const handleCancelSpace = async (id) => {
        if (!confirm("Are you sure you want to force-end this space?")) return;
        try {
            await spaceService.cancelSpace(id);
            fetchSpaces();
        } catch (error) {
            console.error("Failed to cancel space", error);
        }
    };

    const handleDeleteSpace = async (id) => {
        if (!confirm("PERMANENT DELETE: This will remove all history of this space. Continue?")) return;
        try {
            await spaceService.deleteSpace(id);
            fetchSpaces();
        } catch (error) {
            console.error("Failed to delete space", error);
        }
    };

    const stats = useMemo(() => ({
        active: spaces.filter(s => s.status === 'active' || s.status === 'live').length,
        scheduled: spaces.filter(s => s.status === 'scheduled').length,
        ended: spaces.filter(s => s.status === 'ended' || s.status === 'finished').length,
    }), [spaces]);

    return (
        <div className="space-y-8 p-1 selection:bg-blue-500/30">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-white mb-2 uppercase italic tracking-tighter">Space Central</h1>
                    <p className="text-gray-400 font-medium tracking-wide">Manage and schedule audio conversations across the platform.</p>
                </div>
                
                <div className="flex items-center gap-4">
                    <div className="flex gap-2">
                        <div className="bg-[#1a1a1c] border border-white/5 rounded-2xl px-5 py-3 flex flex-col shadow-xl">
                            <span className="text-[9px] font-black uppercase text-gray-500 mb-1 tracking-widest">Active</span>
                            <span className="text-xl font-black text-red-500">{stats.active}</span>
                        </div>
                        <div className="bg-[#1a1a1c] border border-white/5 rounded-2xl px-5 py-3 flex flex-col shadow-xl">
                            <span className="text-[9px] font-black uppercase text-gray-500 mb-1 tracking-widest">Planned</span>
                            <span className="text-xl font-black text-blue-500">{stats.scheduled}</span>
                        </div>
                    </div>
                    
                    <Button 
                        onClick={() => setIsModalOpen(true)}
                        className="h-14 px-8 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-2xl shadow-lg shadow-blue-500/20 gap-2 uppercase tracking-widest text-xs"
                    >
                        <Plus className="w-5 h-5 stroke-[3px]" />
                        Schedule Space
                    </Button>
                </div>
            </div>

            {/* Filter Navigation */}
            <div className="flex items-center justify-between">
                <div className="flex bg-[#1a1a1c] p-1.5 rounded-[22px] border border-white/5 shadow-inner">
                    {[
                        { id: 'active', label: 'Live Now', icon: Radio, color: 'text-red-500' },
                        { id: 'scheduled', label: 'Upcoming', icon: Calendar, color: 'text-blue-500' },
                        { id: 'ended', label: 'History', icon: History, color: 'text-gray-500' }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-3 px-8 py-3 rounded-[18px] text-[11px] font-black uppercase tracking-[2px] transition-all ${
                                activeTab === tab.id 
                                    ? 'bg-blue-600 text-white shadow-2xl' 
                                    : 'text-gray-500 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-white' : tab.color}`} />
                            {tab.label}
                            {stats[tab.id] > 0 && (
                                <span className={`ml-1 w-5 h-5 rounded-full flex items-center justify-center text-[9px] ${activeTab === tab.id ? 'bg-black/20 text-white' : 'bg-white/5 text-gray-500'}`}>
                                    {stats[tab.id]}
                                </span>
                            )}
                        </button>
                    ))}
                </div>
                
                <div className="relative group flex items-center">
                    <Search className="absolute left-4 w-4 h-4 text-gray-600 group-focus-within:text-blue-400 transition-colors" />
                    <input 
                        type="text" 
                        placeholder="Search by title or host..." 
                        className="bg-[#1a1a1c] border border-white/5 rounded-2xl pl-12 pr-6 py-3.5 text-sm text-white placeholder-gray-700 focus:outline-none focus:border-blue-500/30 w-72 transition-all shadow-inner"
                    />
                </div>
            </div>

            {/* Grid Content */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8 pb-20">
                <AnimatePresence mode="popLayout">
                    {filteredSpaces.length === 0 ? (
                        <motion.div 
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="col-span-full py-32 bg-[#1a1a1c]/50 border border-dashed border-white/5 rounded-[40px] flex flex-col items-center text-center backdrop-blur-sm"
                        >
                            <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mb-8">
                                <Mic className="w-12 h-12 text-gray-800" />
                            </div>
                            <h3 className="text-2xl font-black text-white mb-3 uppercase tracking-tight">No {activeTab} spaces</h3>
                            <p className="text-gray-500 max-w-sm font-medium leading-relaxed">
                                {activeTab === 'active' ? "There are no live conversations happening right now." : 
                                 activeTab === 'scheduled' ? "No upcoming events have been planned yet." : 
                                 "The archival history of spaces is empty."}
                            </p>
                        </motion.div>
                    ) : (
                        filteredSpaces.map((space) => (
                            <SpaceCard 
                                key={space.id} 
                                space={space} 
                                onCancel={handleCancelSpace}
                                onDelete={handleDeleteSpace}
                            />
                        ))
                    )}
                </AnimatePresence>
            </div>

            {/* Scheduling Modal */}
            <ScheduleModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                onSuccess={fetchSpaces}
            />
        </div>
    );
}

function SpaceCard({ space, onCancel, onDelete }) {
    const isLive = space.status === 'active' || space.status === 'live';
    const isScheduled = space.status === 'scheduled';
    const isEnded = space.status === 'ended' || space.status === 'finished';

    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
        >
            <Card className="bg-[#151516] border-white/5 rounded-[36px] overflow-hidden group hover:border-white/10 transition-all hover:bg-[#1a1a1c] shadow-[0_16px_32px_-12px_rgba(0,0,0,0.5)] h-full flex flex-col border border-white/5">
                <div className="p-8 pb-2 flex items-start justify-between">
                    <Badge className={`border-none px-4 py-2 rounded-full font-black uppercase text-[9px] tracking-[2px] ${
                        isLive ? "bg-red-500/10 text-red-500 animate-pulse" : 
                        isEnded ? "bg-gray-800 text-gray-500" : "bg-blue-500/10 text-blue-400"
                    }`}>
                        {isLive ? 'On Air' : isEnded ? 'Archived' : 'Scheduled'}
                    </Badge>
                    
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-11 w-11 text-gray-600 hover:text-white rounded-2xl bg-white/5 hover:bg-white/10 transition-all">
                                <MoreVertical className="h-5 w-5" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-[#121214] border-white/10 text-white rounded-[24px] p-2 min-w-[200px] shadow-3xl">
                            {isLive && (
                                <DropdownMenuItem 
                                    className="text-white focus:text-white focus:bg-blue-600/20 cursor-pointer rounded-xl h-12 px-4 font-bold" 
                                    onClick={() => onCancel(space.id)}
                                >
                                    <Ban className="mr-3 h-5 w-5" /> End Conversation
                                </DropdownMenuItem>
                            )}
                             <DropdownMenuItem 
                                className="text-red-500 focus:text-red-500 focus:bg-red-500/10 cursor-pointer rounded-xl h-12 px-4 font-bold" 
                                onClick={() => onDelete(space.id)}
                            >
                                <Trash2 className="mr-3 h-5 w-5" /> Delete Permanently
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                <CardContent className="p-8 flex flex-col flex-1">
                    <h3 className="text-2xl font-black text-white mb-2 leading-[1.1] transition-colors uppercase tracking-tight group-hover:text-blue-400">
                        {space.title}
                    </h3>
                    <p className="text-sm text-gray-500 mb-8 line-clamp-2 leading-relaxed">
                        {space.description || "No additional context provided for this audio space."}
                    </p>
                    
                    {/* User Badge */}
                    <div className="flex items-center gap-4 mb-8 p-4 bg-white/3 rounded-[24px] border border-white/5 transition-all group-hover:bg-white/5 shadow-inner">
                        <div className="h-12 w-12 rounded-full bg-blue-600 flex items-center justify-center font-black text-white text-xl shadow-lg border-2 border-black/10">
                            {(space.host?.profile?.name || space.host?.email)?.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex flex-col min-w-0">
                            <span className="text-sm font-black text-gray-100 truncate">{space.host?.profile?.name || space.host?.email}</span>
                            <span className="text-[10px] text-blue-500/80 font-black uppercase tracking-[1px] mt-1">Host</span>
                        </div>
                    </div>

                    {/* Metrics/Time */}
                    <div className="grid grid-cols-2 gap-4 mb-8">
                        <div className="bg-white/2 p-4 rounded-[24px] border border-white/5">
                            <div className="flex items-center gap-2 mb-2">
                                <Users className="w-3.5 h-3.5 text-blue-400" />
                                <span className="text-[10px] font-black uppercase tracking-widest text-gray-600">Audience</span>
                            </div>
                            <span className="text-2xl font-black text-white">{space.participantCount || 0}</span>
                        </div>
                        <div className="bg-white/2 p-4 rounded-[24px] border border-white/5">
                            <div className="flex items-center gap-2 mb-2">
                                <Clock className="w-3.5 h-3.5 text-blue-400" />
                                <span className="text-[10px] font-black uppercase tracking-widest text-gray-600">
                                    {isScheduled ? 'Scheduled' : 'Started'}
                                </span>
                            </div>
                            <span className="text-lg font-black text-white truncate">
                                {space.scheduledAt ? format(new Date(space.scheduledAt), 'MMM d, p') : 
                                 space.createdAt ? format(new Date(space.createdAt), 'p') : 'N/A'}
                            </span>
                        </div>
                    </div>

                    <div className="mt-auto pt-6 flex items-center justify-between border-t border-white/5">
                        <div className="flex items-center gap-2">
                            <Badge className="bg-white/5 hover:bg-white/10 text-gray-400 text-[9px] font-bold py-1 px-3 rounded-full border-none cursor-default uppercase">
                                Audio Space
                            </Badge>
                        </div>
                        {isLive && (
                             <div className="flex items-center gap-2 text-red-500">
                                <motion.div animate={{ opacity: [1, 0, 1] }} transition={{ repeat: Infinity, duration: 1 }} className="w-2 h-2 bg-red-500 rounded-full" />
                                <span className="text-[11px] font-black uppercase tracking-[1px]">Hot Link</span>
                             </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}

function ScheduleModal({ isOpen, onClose, onSuccess }) {
    const adminUser = getCurrentUser();
    const [formData, setFormData] = useState({ 
        title: '', 
        description: '', 
        scheduledAt: '', 
        hostId: adminUser?.id || '' 
    });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await spaceService.scheduleSpace(formData);
            onSuccess();
            onClose();
            setFormData({ 
                title: '', 
                description: '', 
                scheduledAt: '', 
                hostId: adminUser?.id || '' 
            });
        } catch (error) {
            console.error(error);
            alert("Failed to schedule space: " + (error.message || 'Unknown error'));
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/90 backdrop-blur-2xl">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bg-[#121214] border border-white/10 w-full max-w-xl rounded-[40px] shadow-3xl overflow-hidden p-10">
                <div className="flex items-center justify-between mb-10">
                    <div>
                        <h2 className="text-3xl font-black text-white uppercase tracking-tighter italic">Schedule Event</h2>
                        <p className="text-blue-500/60 text-[10px] font-black uppercase tracking-widest mt-1">Direct Audio Broadcast</p>
                    </div>
                    <button onClick={onClose} className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl text-gray-500 transition-all"><X /></button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-8">
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-4">Room Title</label>
                            <input 
                                required
                                value={formData.title} 
                                onChange={e => setFormData({...formData, title: e.target.value})}
                                className="w-full h-16 bg-white/3 border border-white/5 rounded-[24px] px-8 text-white font-black text-lg focus:outline-none focus:border-blue-500/50 transition-all" 
                                placeholder="Enter space name..."
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-4">Description</label>
                            <textarea 
                                value={formData.description} 
                                onChange={e => setFormData({...formData, description: e.target.value})}
                                className="w-full bg-white/3 border border-white/5 rounded-[24px] p-8 text-white font-bold focus:outline-none focus:border-blue-500/50 transition-all resize-none" 
                                rows={3}
                                placeholder="What's this about?"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-4">Start Time</label>
                            <input 
                                type="datetime-local"
                                required
                                value={formData.scheduledAt} 
                                onChange={e => setFormData({...formData, scheduledAt: e.target.value})}
                                className="w-full h-16 bg-white/3 border border-white/5 rounded-[24px] px-8 text-white font-bold focus:outline-none focus:border-blue-500/50 transition-all [color-scheme:dark]" 
                            />
                        </div>
                    </div>

                    <div className="flex gap-4 pt-4">
                        <Button type="button" variant="ghost" onClick={onClose} className="flex-1 h-16 rounded-[24px] font-black uppercase tracking-widest text-gray-500">Cancel</Button>
                        <Button type="submit" disabled={loading} className="flex-2 h-16 bg-blue-600 text-white hover:bg-blue-500 rounded-[24px] font-black uppercase tracking-widest shadow-2xl">
                            {loading ? <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : "Confirm Schedule"}
                        </Button>
                    </div>
                </form>
            </motion.div>
        </div>
    );
}
