import React from 'react';
import { useIsSpeaking } from '@livekit/components-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Shield, Crown, MoreHorizontal, User } from 'lucide-react';
import ModerationMenu from './ModerationMenu';
import { spacesAPI } from '../../services/spacesAPI';
import { toast } from 'sonner';

const ParticipantTile = ({ participant, isHost, spaceId, isSpeaker = false }) => {
    // Determine speaking status
    let isSpeaking = false;
    try { isSpeaking = useIsSpeaking(participant); } catch (e) {}

    // Extract correct user display information
    const metadata = participant?.metadata ? JSON.parse(participant.metadata) : {};
    const participantRole = metadata.role || (isSpeaker ? 'speaker' : 'listener');
    const displayName = participant?.name || metadata.name || participant?.identity || 'User';

    const handleQuickMute = async (e) => {
        e.stopPropagation();
        try {
            // If they are a panelist/speaker, demoting to listener effectively mutes them securely.
            // If you only want to mute their track, LiveKit SDK handles mutable tracks locally, but server-side demote is safer for hosts.
            await spacesAPI.demoteUser(spaceId, participant.identity);
            toast.success(`${displayName} was muted/demoted`);
        } catch (error) {
            toast.error("Failed to mute user");
        }
    };

    return (
        <div className="relative flex flex-col items-center group">
            {/* Avatar Container */}
            <div className={`relative ${isSpeaker ? 'w-24 h-24 sm:w-28 sm:h-28' : 'w-16 h-16 sm:w-20 sm:h-20'}`}>
                {/* Speaking Animated Rings (Blue) */}
                <AnimatePresence>
                    {isSpeaking && (
                        <>
                            <motion.div
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1.3, opacity: 0.4 }}
                                exit={{ scale: 0.8, opacity: 0 }}
                                transition={{ repeat: Infinity, duration: 1.5, ease: 'easeOut' }}
                                className="absolute inset-0 rounded-full border-2 border-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.4)]"
                            />
                            <motion.div
                                initial={{ scale: 1, opacity: 0 }}
                                animate={{ scale: 1.5, opacity: 0.1 }}
                                exit={{ scale: 1, opacity: 0 }}
                                transition={{ repeat: Infinity, duration: 2, ease: 'easeOut' }}
                                className="absolute inset-0 rounded-full bg-blue-500/10"
                            />
                        </>
                    )}
                </AnimatePresence>

                {/* Main Avatar Wrapper (Blue) */}
                <div className={`relative w-full h-full rounded-full p-1 bg-gradient-to-br transition-all duration-500 ${isSpeaking ? 'from-blue-400 to-blue-600 shadow-[0_0_25px_rgba(59,130,246,0.6)]' : 'from-white/10 to-transparent'}`}>
                    <div className="w-full h-full rounded-full bg-[#1c1c1e] flex items-center justify-center overflow-hidden border-2 border-black/20">
                        {displayName ? (
                            <div className="text-white font-bold text-2xl uppercase tracking-tighter">
                                {displayName?.[0]}
                            </div>
                        ) : (
                            <User className="w-10 h-10 text-gray-700" />
                        )}
                    </div>
                </div>

                {/* Badges/Markers */}
                <div className="absolute -bottom-1 -right-1 flex gap-1.5 translate-y-1">
                    {participantRole === 'host' && (
                        <div className="p-1 px-1.5 bg-[#1c1c1e] border border-blue-500/30 rounded-full shadow-2xl flex items-center gap-1">
                            <span className="text-[8px] text-blue-400 font-black uppercase tracking-tighter">Host</span>
                        </div>
                    )}
                    {/* Only show mute indicator for speakers who are muted */}
                    {isSpeaker && !participant?.isMicrophoneEnabled && (
                        <div className="p-1.5 bg-gray-900 border border-white/5 rounded-full shadow-2xl">
                            <MicOff className="w-3 h-3 text-gray-500" />
                        </div>
                    )}
                </div>
            </div>

            {/* Info Below */}
            <div className="mt-6 text-center">
                <p className={`text-sm font-black tracking-tight max-w-[120px] truncate transition-all duration-300 ${isSpeaking ? 'text-blue-400 scale-110' : 'text-gray-100 group-hover:text-white'}`}>
                    {displayName}
                </p>
                {/* Visual Indicator of Connection Status */}
                <div className="flex items-center justify-center gap-1.5 mt-0.5 opacity-40 group-hover:opacity-100 transition-opacity">
                     <div className={`w-1.5 h-1.5 rounded-full ${isSpeaking ? 'bg-blue-500' : 'bg-gray-700'}`} />
                     <span className="text-[10px] uppercase font-black tracking-[1px] text-gray-500">
                        {participantRole === 'host' ? 'Admin' : participantRole === 'speaker' ? 'Panelist' : 'Member'}
                    </span>
                </div>
            </div>

            {/* Moderation Controls (on hover) */}
            {isHost && participantRole !== 'host' && (
                <div className="absolute top-0 right-0 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-transform hover:scale-105 z-20">
                    {/* Direct Quick-Action Mute/Unmute Toggle requested by User */}
                    <button 
                        onClick={handleQuickMute}
                        className="p-2 bg-black border border-white/5 rounded-xl shadow-2xl hover:bg-blue-600 hover:text-white transition-all text-gray-400 tooltip"
                        title={isSpeaker ? "Mute User" : "User is already muted"}
                    >
                        {isSpeaker ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </button>
                    
                    <ModerationMenu 
                        participant={participant} 
                        currentRole={participantRole} 
                    >
                        <button className="p-2 bg-black border border-white/5 rounded-xl shadow-2xl hover:bg-blue-500 hover:text-black transition-all">
                            <MoreHorizontal className="w-4 h-4" />
                        </button>
                    </ModerationMenu>
                </div>
            )}
        </div>
    );
};

export default ParticipantTile;
