import React, { useEffect, useState, useMemo } from 'react';
import { spacesAPI } from '../../services/spacesAPI';
import useSpacesStore from '../../store/useSpacesStore';
import { Mic, Radio, Plus, Users, Search, Filter, History, Calendar, Trash2, Clock, MapPin, Sparkles, ChevronRight, MoreHorizontal } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import CreateSpaceModal from './CreateSpaceModal';

export default function SpacesList({ onJoin }) {
    const { spaces, setSpaces, joinRoomInfo } = useSpacesStore();
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('live'); // live, upcoming, finished
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    const fetchSpaces = async () => {
        try {
            const data = await spacesAPI.getAllSpaces();
            const validArray = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
            setSpaces(validArray);
        } catch (error) {
            console.error("Failed to fetch spaces", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSpaces();
        const int = setInterval(fetchSpaces, 20000);
        return () => clearInterval(int);
    }, []);

    const filteredSpaces = useMemo(() => {
        const now = new Date();
        return spaces.filter(s => {
            const isLive = s.status === 'active' || s.status === 'live' || (s.status === 'scheduled' && new Date(s.scheduledAt) <= now);
            const isUpcoming = s.status === 'scheduled' && new Date(s.scheduledAt) > now;

            if (activeTab === 'live') return isLive;
            if (activeTab === 'upcoming') return isUpcoming;
            if (activeTab === 'finished') return s.status === 'ended' || s.status === 'finished';
            return true;
        });
    }, [spaces, activeTab]);

    const handleJoin = async (space) => {
        if (space.status === 'ended' || space.status === 'finished') {
            alert("This space has already ended. You can view the highlights soon!");
            return;
        }
        try {
            const result = await spacesAPI.joinSpace(space.id);
            if (result.token) {
                joinRoomInfo(space, result.token, result.role);
                if (onJoin) onJoin(space.id);
            }
        } catch (error) {
            alert(error.response?.data?.error || "Failed to join space");
        }
    };

    const handleDelete = async (e, spaceId) => {
        e.stopPropagation();
        if(!confirm("Are you sure you want to delete this space?")) return;
        try {
            await spacesAPI.deleteSpace(spaceId);
            fetchSpaces();
        } catch (e) {
            alert("Failed to delete space.");
        }
    }

    return (
        <div className="max-w-[95%] lg:max-w-7xl mx-auto px-4 md:px-8 py-10 selection:bg-blue-500/30">
            {/* Top Navigation / Header */}
            <header className="flex flex-col xl:flex-row xl:items-end justify-between gap-8 mb-12">
                <div className="flex-1">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="bg-blue-500 p-2 rounded-xl shadow-lg shadow-blue-500/20">
                            <Radio className="w-6 h-6 text-white" />
                        </div>
                        <h1 className="text-3xl font-black text-white tracking-tighter uppercase italic">Werfie Spaces</h1>
                    </div>
                    <p className="text-gray-400 font-medium leading-relaxed max-w-lg">
                        Surround yourself with incredible conversations. Real people, real voices, real time.
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="relative group w-full sm:w-auto">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600 transition-colors group-focus-within:text-blue-500" />
                        <input 
                            type="text" 
                            placeholder="Find a topic or host..." 
                            className="bg-[#10141a]/50 border border-white/5 rounded-2xl pl-12 pr-6 py-4 text-sm text-white placeholder-gray-700 focus:outline-none focus:border-blue-500/30 w-full sm:w-80 transition-all font-bold shadow-inner"
                        />
                    </div>
                    <button 
                        onClick={() => setIsCreateModalOpen(true)}
                        className="h-14 px-8 bg-blue-500 hover:bg-blue-400 text-white font-black rounded-2xl shadow-xl shadow-blue-500/20 flex items-center gap-3 transition-all transform active:scale-95 uppercase tracking-widest text-[11px] w-full sm:w-auto justify-center"
                    >
                        <Plus className="w-5 h-5 stroke-[3px]" />
                        Start Space
                    </button>
                </div>
            </header>

            {/* Filter Tabs (Premium Style) */}
            <div className="flex bg-[#10141a] p-1.5 rounded-[22px] border border-white/5 mb-10 overflow-x-auto w-full md:w-max no-scrollbar shadow-2xl">
                {[
                    { id: 'live', label: 'Live Now', icon: Radio },
                    { id: 'upcoming', label: 'Upcoming', icon: Calendar },
                    { id: 'finished', label: 'Finished', icon: History }
                ].map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-3 px-8 py-3.5 rounded-[18px] text-[11px] font-black uppercase tracking-[2px] transition-all whitespace-nowrap ${
                            activeTab === tab.id 
                                ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20' 
                                : 'text-gray-500 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-white' : 'text-gray-500'}`} />
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Content List */}
            <div className="space-y-6">
                {loading && spaces.length === 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-64 bg-white/3 rounded-[40px] animate-pulse border border-white/5" />)}
                    </div>
                ) : filteredSpaces.length === 0 ? (
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="py-32 bg-[#10141a]/50 border border-dashed border-white/5 rounded-[40px] flex flex-col items-center text-center backdrop-blur-sm shadow-inner"
                    >
                        <div className="relative mb-8">
                             <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-2xl animate-pulse" />
                             <div className="relative w-24 h-24 bg-white/5 rounded-full flex items-center justify-center border border-white/10 group overflow-hidden">
                                <Mic className="w-10 h-10 text-gray-800 transition-transform group-hover:scale-110" />
                            </div>
                        </div>
                        <h3 className="text-2xl font-black text-white mb-3 uppercase tracking-tight">No {activeTab} spaces found</h3>
                        <p className="text-gray-500 max-w-sm font-medium leading-relaxed px-6">
                            {activeTab === 'live' ? "The stage is quiet for now. Be the first to start a conversation!" : 
                             activeTab === 'upcoming' ? "No schedule events are on the radar. Check back later." : 
                             "No archival audio for this category yet."}
                        </p>
                    </motion.div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-8 pb-20">
                        <AnimatePresence mode="popLayout">
                            {filteredSpaces.map((space) => (
                                <motion.div
                                    layout
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    key={space.id}
                                    onClick={() => handleJoin(space)}
                                    className="group relative bg-[#18181b] hover:bg-[#10141a] border border-white/5 hover:border-blue-500/20 p-8 rounded-[40px] cursor-pointer transition-all duration-500 shadow-[0_16px_32px_-12px_rgba(0,0,0,0.5)] flex flex-col min-h-[300px]"
                                >
                                    {/* Status Badge Tag */}
                                     <div className="absolute top-8 right-8">
                                         {space.status === 'active' || space.status === 'live' || (space.status === 'scheduled' && new Date(space.scheduledAt) <= new Date()) ? (
                                             <div className="flex items-center gap-2 bg-red-600/10 border border-red-500/20 px-3 py-1 rounded-full">
                                                <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                                                <span className="text-[9px] font-black text-red-500 uppercase tracking-widest">Live Now</span>
                                             </div>
                                         ) : space.status === 'scheduled' ? (
                                             <div className="flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 px-3 py-1 rounded-full">
                                                <Calendar className="w-3 h-3 text-blue-500" />
                                                <span className="text-[9px] font-black text-blue-500 uppercase tracking-widest">Upcoming</span>
                                             </div>
                                         ) : (
                                             <div className="flex items-center gap-2 bg-white/5 border border-white/5 px-3 py-1 rounded-full">
                                                <History className="w-3 h-3 text-gray-500" />
                                                <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest">Archived</span>
                                             </div>
                                         )}
                                    </div>

                                    <div className="flex-1">
                                        <div className="flex items-center gap-4 mb-6">
                                            <div className="w-14 h-14 rounded-[20px] bg-blue-500 flex items-center justify-center font-black text-white text-xl shadow-xl transition-transform group-hover:scale-105 shadow-blue-500/20">
                                                {(space.host?.profile?.name || space.host?.email)?.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <h3 className="text-xl font-black text-white leading-tight group-hover:text-blue-400 transition-colors uppercase tracking-tight line-clamp-1">
                                                    {space.title}
                                                </h3>
                                                <p className="text-[10px] font-black text-blue-500/60 uppercase tracking-[2px] mt-1 italic flex items-center gap-1">
                                                    <Sparkles className="w-3 h-3" /> {space.host?.profile?.name || 'User'}
                                                </p>
                                            </div>
                                        </div>

                                        <p className="text-sm text-gray-500 font-medium line-clamp-3 leading-relaxed mb-8">
                                            {space.description || "A deep dive into the world of creative executive minds and community leaders."}
                                        </p>
                                    </div>

                                    {/* Footer Information */}
                                    <div className="mt-auto flex items-center justify-between border-t border-white/5 pt-6">
                                        <div className="flex items-center gap-6">
                                            <div className="flex items-center gap-2">
                                                <Users className="w-4 h-4 text-gray-600" />
                                                <span className="text-xs font-black text-gray-300 uppercase tracking-widest">{space._count?.participants || space.participantCount || 0}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Clock className="w-4 h-4 text-gray-600" />
                                                <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest">
                                                    {space.scheduledAt ? new Date(space.scheduledAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 
                                                     new Date(space.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <button 
                                                onClick={(e) => handleDelete(e, space.id)}
                                                className="p-3 bg-white/5 hover:bg-red-500/10 text-gray-600 hover:text-red-400 rounded-2xl border border-white/5 transition-all opacity-0 group-hover:opacity-100"
                                                title="Delete Space"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                            <button className="p-3 bg-blue-500/10 hover:bg-blue-500 text-blue-400 hover:text-white rounded-2xl border border-blue-500/20 transition-all font-black text-[9px] uppercase tracking-widest px-5 shadow-xl active:scale-95">
                                                Join Now
                                            </button>
                                        </div>
                                    </div>

                                    {/* Background Decor */}
                                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent rounded-[40px] opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-700" />
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </div>

            <CreateSpaceModal 
                isOpen={isCreateModalOpen} 
                onClose={() => setIsCreateModalOpen(false)} 
                onCreated={() => fetchSpaces()}
            />
        </div>
    );
}
