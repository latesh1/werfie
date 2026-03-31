import React, { useState, useEffect, useMemo } from 'react';
import {
    LiveKitRoom,
    RoomAudioRenderer,
    useParticipants,
    useLocalParticipant,
    useRoomContext,
    ControlBar,
    TrackToggle,
    DisconnectButton,
    RoomContext
} from '@livekit/components-react';
import '@livekit/components-styles';
import { motion, AnimatePresence } from 'framer-motion';
import { spacesAPI } from '../../services/spacesAPI';
import useSpacesStore from '../../store/useSpacesStore';
import { Users, X, Info, Shield, Radio, Search, Inbox, CreditCard, Settings, User, Bell } from 'lucide-react';
import ParticipantTile from './ParticipantTile';
import SpaceControls from './SpaceControls';

// Main space room view with Premium UI
export default function SpaceRoom({ spaceId, onLeave }) {
    const { currentSpace, roomToken, role, leaveRoom } = useSpacesStore();
    const [livekitWsUrl] = useState(import.meta.env.VITE_LIVEKIT_WS_URL || 'ws://localhost:7880');
    const [isHandRaised, setIsHandRaised] = useState(false);
    const [participantCount, setParticipantCount] = useState(0);
    const [forceMock, setForceMock] = useState(false); // Add gracefully degrade to mock state

    const handleLeave = async () => {
        try { await spacesAPI.leaveSpace(spaceId); } catch (e) {}
        leaveRoom();
        if (onLeave) onLeave();
    };

    const handleEndSpace = async () => {
        if (window.confirm('End this space for everyone?')) {
            try {
                await spacesAPI.endSpace(spaceId);
                handleLeave();
            } catch (e) { console.error(e); }
        }
    };

    const toggleHand = async () => {
        try {
            if (isHandRaised) {
                await spacesAPI.lowerHand(spaceId);
                setIsHandRaised(false);
            } else {
                await spacesAPI.raiseHand(spaceId);
                setIsHandRaised(true);
            }
        } catch (e) { console.error('Hand raise failed', e); }
    };

    if (!roomToken || !currentSpace) {
        return (
            <div className="fixed inset-0 bg-[#0a0c10] flex items-center justify-center text-blue-400/60 font-mono tracking-widest uppercase animate-pulse">
                Establishing Secure Link...
            </div>
        );
    }

    // Determine if we should use Mock logic (if LiveKit is unreachable on localhost)
    const isMock = roomToken.startsWith('mock-token-') || forceMock;

    return (
        <div className="fixed inset-0 z-50 bg-[#0a0c10] flex text-white font-sans selection:bg-blue-500/30">
            {/* Sidebar Removed as per request */}

            {/* Main Content Area */}
            {isMock ? (
                <LiveKitRoom
                    connect={false}
                    serverUrl="wss://dummy.livekit.io"
                    token="dummy-fallback-token"
                    className="flex-1 flex flex-col relative bg-gradient-to-br from-[#1c1c1e] to-[#0a0c10]"
                >
                     <RoomContent 
                        space={currentSpace}
                        role={role}
                        onLeave={handleLeave}
                        onEnd={handleEndSpace}
                        isHandRaised={isHandRaised}
                        onRaiseHand={toggleHand}
                        mockParticipants={[]} // Mock participants could be added here
                        isMock={true}
                    />
                </LiveKitRoom>
            ) : (
                <LiveKitRoom
                    audio={role === 'host' || role === 'speaker'}
                    token={roomToken}
                    serverUrl={livekitWsUrl}
                    onDisconnected={() => {
                        console.warn('LiveKit connection lost or failed. Degrading to mock UI to prevent ejection.');
                        setForceMock(true); // Prevent auto-eject and switch to UI mode
                    }}
                    className="flex-1 flex flex-col relative bg-gradient-to-br from-[#1c1c1e] to-[#0a0c10]"
                >
                    <RoomAudioRenderer />
                    <RoomContent 
                        space={currentSpace}
                        role={role}
                        onLeave={handleLeave}
                        onEnd={handleEndSpace}
                        isHandRaised={isHandRaised}
                        onRaiseHand={toggleHand}
                        isMock={false}
                    />
                </LiveKitRoom>
            )}
        </div>
    );
}

const RoomContent = ({ space, role, onLeave, onEnd, isHandRaised, onRaiseHand, mockParticipants, isMock }) => {
    return (
        <>
            {/* Header */}
            <header className="flex items-center justify-between px-10 py-8">
                <div className="flex items-center gap-4">
                    <span className="text-2xl">👋</span>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-100">{space.title}</h1>
                </div>

                <div className="relative flex items-center">
                    <Search className="absolute left-3 w-4 h-4 text-gray-500" />
                    <input 
                        type="text" 
                        placeholder="Search Rooms" 
                        className="bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-blue-500/50 w-64 transition-all" 
                    />
                </div>
            </header>

            {/* Participants Grid */}
            <main className="flex-1 overflow-y-auto px-10 pb-40">
                <ParticipantLayout 
                    spaceId={space.id} 
                    hostRole={role} 
                    mockParticipants={mockParticipants}
                />
            </main>

            {/* Footer Controls */}
            <SpaceControls 
                role={role}
                isHandRaised={isHandRaised}
                onRaiseHand={onRaiseHand}
                onLeave={onLeave}
                onEnd={onEnd}
                spaceId={space.id}
                isMock={isMock}
            />
        </>
    );
};



const ParticipantLayout = ({ spaceId, hostRole, mockParticipants }) => {
    // If we have real participants from LiveKit context, use them.
    // Otherwise, we might be in a LiveKitRoom but it's empty, or in Mock mode.
    let participants = [];
    try {
        participants = useParticipants();
    } catch (e) {}

    // Categorize
    const speakers = participants.filter(p => {
        const metadata = p.metadata ? JSON.parse(p.metadata) : {};
        const role = metadata.role || 'listener';
        return role === 'host' || role === 'speaker';
    });

    const listeners = participants.filter(p => {
        const metadata = p.metadata ? JSON.parse(p.metadata) : {};
        const role = metadata.role || 'listener';
        return role === 'listener';
    });

    // If empty (local dev / mock), add the host manually for visual feedback
    if (participants.length === 0) {
        return (
             <div className="py-8">
                <div className="mb-16">
                    <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-8 px-2">Speakers</h3>
                    <div className="flex flex-wrap gap-x-12 gap-y-10">
                        {/* Host Placeholder */}
                        <div className="flex flex-col items-center gap-3">
                            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 p-0.5 shadow-2xl">
                                <div className="w-full h-full rounded-full bg-[#0a0c10] flex items-center justify-center overflow-hidden border-4 border-[#0a0c10]">
                                    <User className="w-10 h-10 text-blue-500/50" />
                                </div>
                            </div>
                            <div className="text-center">
                                <div className="text-sm font-bold text-gray-200 flex items-center gap-1 justify-center">
                                    <span className="text-blue-400">👑</span> Host
                                </div>
                                <div className="text-[10px] text-gray-500 font-bold uppercase">Speaking</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div>
                    <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-8 px-2">Listeners</h3>
                    <div className="flex flex-wrap gap-x-8 gap-y-8 opacity-50">
                        {[1, 2, 3, 4, 5].map(i => (
                            <div key={i} className="flex flex-col items-center gap-2">
                                <div className="w-14 h-14 rounded-full bg-gray-800 flex items-center justify-center overflow-hidden border border-white/5">
                                    <User className="w-6 h-6 text-gray-600" />
                                </div>
                                <div className="text-[10px] text-gray-600 font-bold">User {i}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="py-8">
            <div className="mb-16">
                <div className="flex items-center justify-between mb-8 px-2">
                    <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest">Speakers</h3>
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                        <span className="text-[10px] font-black text-green-500 uppercase tracking-widest">Live</span>
                    </div>
                </div>
                <div className="flex flex-wrap gap-x-12 gap-y-10">
                    {speakers.map(p => (
                        <ParticipantTile 
                            key={p.sid} 
                            participant={p} 
                            spaceId={spaceId}
                            isSpeaker={true} 
                            isHost={hostRole === 'host'}
                        />
                    ))}
                </div>
            </div>

            <div>
                 <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-8 px-2">Listeners</h3>
                 <div className="flex flex-wrap gap-x-8 gap-y-8">
                    {listeners.map(p => (
                        <ParticipantTile 
                            key={p.sid} 
                            participant={p} 
                            spaceId={spaceId}
                            isSpeaker={false} 
                            isHost={hostRole === 'host'}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};
