import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Hand, Users, LogOut, Shield, Heart, Flame, Clapperboard, MoreHorizontal, MessageSquare, HandMetal, ThumbsDown, User } from 'lucide-react';
import { TrackToggle } from '@livekit/components-react';
import { useSpaceSync } from '../../hooks/useSpaceSync';
import { toast } from 'sonner';

const SpaceControls = ({ role, isHandRaised, onRaiseHand, onLeave, onEnd, participantCount, spaceId, isMock }) => {
    const isInteractive = role === 'host' || role === 'speaker';
    const { broadcastEvent } = useSpaceSync(spaceId);
    const [isMutedMock, setIsMutedMock] = useState(false);

    const sendReaction = (emoji) => {
        if (!isMock) {
            broadcastEvent('REACTION', { emoji });
        }
        
        // Provide visual feedback for the user in UI mode avoiding a 'dead click'
        toast.success(`You reacted with ${emoji}`, {
            position: 'bottom-center',
            duration: 2000,
        });
    };

    return (
        <motion.div 
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            className="fixed bottom-0 left-0 right-0 p-10 pointer-events-none flex justify-center"
        >
            {/* Themed Control Bar (Blue) */}
            <div className="flex bg-[#0f1115]/90 backdrop-blur-3xl border border-white/10 p-4 sm:p-6 rounded-[32px] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.8)] items-center gap-6 sm:gap-12 pointer-events-auto">
                
                {/* Left: Reactions Area */}
                <div className="flex items-center gap-4 sm:gap-8 hidden md:flex">
                    <button onClick={() => sendReaction('👋')} className="p-2 sm:p-3 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-2xl transition-all hover:scale-110 active:scale-95" title="Wave">
                        <HandMetal className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                    <button onClick={() => sendReaction('👎')} className="p-2 sm:p-3 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-2xl transition-all hover:scale-110 active:scale-95" title="Thumbs Down">
                        <ThumbsDown className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                    <button onClick={() => sendReaction('❤️')} className="p-2 sm:p-3 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-2xl transition-all hover:scale-110 active:scale-95" title="Heart">
                        <Heart className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                    <button onClick={() => sendReaction('🔥')} className="p-2 sm:p-3 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-2xl transition-all hover:scale-110 active:scale-95" title="Fire">
                        <Flame className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                </div>

                {/* Center: Major Mic Control (Blue Theme) */}
                <div className="relative group">
                    {isInteractive ? (
                        <div className="flex items-center justify-center">
                            {/* Outer Pulse Glow (Red when muted, Blue when active) */}
                            <motion.div 
                                animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.8, 0.5] }}
                                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                                className={`absolute inset-0 rounded-full blur-2xl transition-all duration-500 ${isMutedMock ? 'bg-red-500/30 group-hover:bg-red-500/50' : 'bg-blue-500/30 group-hover:bg-blue-500/50'}`}
                            />

                            {/* Avoid dead click by injecting a fake stateful button in fallback mode */}
                            {isMock ? (
                                <button 
                                    onClick={() => setIsMutedMock(!isMutedMock)}
                                    className={`relative p-6 sm:p-8 rounded-full text-white transition-all duration-300 transform active:scale-90 shadow-2xl z-10 
                                        ${isMutedMock ? 'bg-red-500 hover:bg-red-400' : 'bg-blue-500 hover:bg-blue-400'}
                                    `}
                                    title={isMutedMock ? "Unmute" : "Mute"}
                                >
                                    {isMutedMock ? <MicOff className="w-8 h-8 sm:w-10 sm:h-10 text-white" /> : <Mic className="w-8 h-8 sm:w-10 sm:h-10 text-white" />}
                                </button>
                            ) : (
                                <TrackToggle source="microphone" className="relative p-7 sm:p-8 bg-blue-500 rounded-full text-white hover:bg-blue-400 transition-all transform active:scale-90 shadow-2xl z-10">
                                    {(enabled) => enabled ? <Mic className="w-8 h-8 sm:w-10 sm:h-10 text-white" /> : <MicOff className="w-8 h-8 sm:w-10 sm:h-10 text-white" />}
                                </TrackToggle>
                            )}
                        </div>
                    ) : (
                         <button 
                            onClick={onRaiseHand}
                            className={`p-6 sm:p-7 rounded-full relative z-10 transition-all transform active:scale-90 shadow-xl 
                                ${isHandRaised ? 'bg-blue-600 text-white shadow-blue-600/30' : 'bg-white/5 text-gray-400 hover:text-white border border-white/10 hover:border-blue-500/50 hover:bg-blue-500/10'}`}
                            title={isHandRaised ? "Lower Hand" : "Raise Hand to Speak"}
                        >
                            <Hand className={`w-8 h-8 sm:w-10 sm:h-10 ${isHandRaised ? 'animate-bounce' : ''}`} />
                        </button>
                    )}
                </div>

                {/* Right: Leave Button Area */}
                <div className="flex items-center gap-4 sm:gap-6">
                    {/* Participant Counter */}
                    <div className="flex items-center gap-3 bg-[#0a0c10] px-4 py-3 rounded-2xl border border-white/5 shadow-inner">
                        <Users className="w-5 h-5 text-gray-500" />
                        <span className="text-sm font-black tracking-widest text-gray-200">{participantCount || (isMock ? 6 : 0)}</span>
                    </div>

                    {/* Exit/Security Actions */}
                    <div className="flex gap-3 sm:gap-4">
                        {role === 'host' && (
                             <button 
                                onClick={onEnd}
                                className="p-3 sm:p-4 bg-[#0a0c10] hover:bg-red-500/10 rounded-2xl text-blue-500 border border-white/5 hover:border-red-500/20 transition-all hover:text-red-400 shadow-inner group"
                                title="End Room for All"
                            >
                                <Shield className="w-5 h-5 sm:w-6 sm:h-6 group-hover:scale-110 transition-transform" />
                            </button>
                        )}
                        <button 
                            onClick={onLeave}
                            className="px-6 sm:px-10 py-3 sm:py-4 bg-red-600 border border-red-500 hover:bg-red-500 text-white font-black rounded-2xl transition-all transform active:scale-95 flex items-center gap-3 shadow-xl shadow-red-600/20"
                        >
                            <LogOut className="w-5 h-5 sm:w-6 sm:h-6" />
                            <span className="text-xs sm:text-sm uppercase tracking-[2px] hidden sm:block">Leave Room</span>
                        </button>
                    </div>
                </div>

            </div>
        </motion.div>
    );
};

export default SpaceControls;
