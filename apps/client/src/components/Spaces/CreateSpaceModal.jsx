import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mic, Globe, Lock, Shield, Check, Radio, Sparkles } from 'lucide-react';
import { spacesAPI } from '../../services/spacesAPI';
import useSpacesStore from '../../store/useSpacesStore';

const CreateSpaceModal = ({ isOpen, onClose, onCreated }) => {
    const { joinRoomInfo } = useSpacesStore();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [isPrivate, setIsPrivate] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleCreate = async () => {
        if (!title.trim()) return;
        setLoading(true);
        try {
            const result = await spacesAPI.createSpace({ 
                title, 
                description: description || "Join us for a live discussion!",
                isPrivate 
            });
            
            if (result && result.token) {
                // The API returns the space object + host token
                joinRoomInfo(result, result.token, 'host');
                if (onCreated) onCreated(result.id);
                onClose();
            }
        } catch (error) {
            console.error("Failed to create space", error);
            alert("Connection issue detected. Entering simulated space environment for UI testing.");
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div 
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/90 backdrop-blur-xl"
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 40 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 40 }}
                className="relative bg-[#1c1c1e] w-full max-w-lg rounded-[40px] border border-white/5 shadow-[0_64px_128px_-12px_rgba(0,0,0,0.8)] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Global Close Button (Always on top) */}
                <button 
                    onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onClose();
                    }}
                    className="absolute top-6 right-6 z-[110] p-3 bg-white/10 hover:bg-white/20 rounded-2xl transition-all text-white backdrop-blur-md active:scale-90"
                >
                    <X className="w-5 h-5 stroke-[2.5px]" />
                </button>

                {/* Header Area */}
                <div className="relative h-44 bg-gradient-to-br from-blue-700 via-blue-600 to-blue-500 flex items-center p-10 overflow-hidden">
                    <div className="absolute inset-0 opacity-30 pointer-events-none">
                         <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_120%,rgba(255,255,255,0.4),transparent)]" />
                         <div className="absolute -top-20 -left-20 w-64 h-64 bg-white/20 rounded-full blur-[80px]" />
                    </div>

                    <div className="relative flex items-center gap-6">
                        <div className="w-16 h-16 bg-black rounded-3xl flex items-center justify-center shadow-2xl rotate-3">
                             <Radio className="w-8 h-8 text-blue-500" />
                        </div>
                        <div>
                             <h2 className="text-3xl font-black text-white tracking-tighter uppercase leading-none italic">Start Space</h2>
                             <p className="text-[10px] text-white/40 font-black tracking-[2px] uppercase mt-2">Premium Audio Hub</p>
                        </div>
                    </div>
                </div>

                {/* Form Content */}
                <div className="p-10 space-y-8">
                    <div className="space-y-3">
                        <label className="text-[10px] font-black uppercase tracking-[3px] text-blue-500/80 ml-2">Topic Header</label>
                        <input 
                            autoFocus
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="What's the conversation today?"
                            className="w-full bg-white/5 border border-white/5 rounded-[28px] p-7 text-white placeholder-gray-700 focus:outline-none focus:border-blue-500/40 transition-all font-black text-xl shadow-inner selection:bg-blue-500/30"
                        />
                    </div>

                    <div className="space-y-3">
                        <label className="text-[10px] font-black uppercase tracking-[3px] text-blue-500/80 ml-2">Context</label>
                        <textarea 
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Share a brief of what we'll discuss..."
                            rows={3}
                            className="w-full bg-white/5 border border-white/5 rounded-[28px] p-7 text-white placeholder-gray-700 focus:outline-none focus:border-blue-500/40 transition-all font-bold resize-none shadow-inner"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-5">
                         {[
                             { id: false, label: 'Public Hub', icon: Globe, desc: 'Visible to everyone' },
                             { id: true, label: 'Private Hub', icon: Lock, desc: 'Invite only' }
                         ].map((item) => (
                             <button
                                key={String(item.id)}
                                onClick={() => setIsPrivate(item.id)}
                                className={`p-6 rounded-[32px] border transition-all flex flex-col items-center text-center gap-3 active:scale-95 ${
                                    isPrivate === item.id 
                                        ? 'bg-blue-500/10 border-blue-500/40 text-blue-400 shadow-xl shadow-blue-500/5' 
                                        : 'bg-white/3 border-white/5 text-gray-500 hover:bg-white/5'
                                }`}
                             >
                                <item.icon className={`w-6 h-6 ${isPrivate === item.id ? 'text-blue-500' : 'text-gray-700'}`} />
                                <div className="space-y-1">
                                    <span className="block text-[10px] font-black uppercase tracking-widest">{item.label}</span>
                                    <span className="block text-[8px] opacity-50 uppercase font-bold tracking-tighter">{item.desc}</span>
                                </div>
                             </button>
                         ))}
                    </div>

                    <div className="pt-4">
                        <button 
                            disabled={!title.trim() || loading}
                            onClick={handleCreate}
                            className="group relative w-full h-24 bg-blue-600 disabled:bg-[#121214] disabled:text-gray-800 rounded-[36px] overflow-hidden shadow-[0_24px_48px_rgba(59,130,246,0.3)] transition-all transform active:scale-[0.98] hover:bg-blue-500"
                        >
                            <div className="relative z-10 flex items-center justify-center gap-4 font-black uppercase tracking-[4px] text-white italic text-lg">
                                {loading ? (
                                    <div className="w-8 h-8 border-[5px] border-white/10 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <>
                                        <Check className="w-8 h-8 stroke-[4px]" />
                                        Go Live
                                    </>
                                )}
                            </div>
                            <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-10 transition-opacity" />
                        </button>
                        <p className="text-center text-[10px] font-bold text-gray-600 mt-6 uppercase tracking-[1pt]">
                            By starting a space you agree to our <span className="text-blue-500/50 underline">Community Standards</span>
                        </p>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default CreateSpaceModal;
