import React, { useState, useEffect } from 'react';
import {
    LiveKitRoom,
    RoomAudioRenderer,
    ParticipantLoop,
    useParticipants,
    TrackToggle,
    DisconnectButton,
    useIsSpeaking,
} from '@livekit/components-react';
import '@livekit/components-styles';
import { spacesAPI } from '../../services/spacesAPI';
import useSpacesStore from '../../store/useSpacesStore';
import { Mic, MicOff, Hand, Users, LogOut, Settings } from 'lucide-react';

// Custom Participant Tile
const ParticipantTile = ({ participant }) => {
    const isSpeaking = useIsSpeaking(participant);
    const role = participant.metadata || 'listener'; // Usually pass role via metadata or token name
    
    return (
        <div className={`relative flex flex-col items-center justify-center p-4 rounded-xl bg-[#1c1c1e] border-2 transition-all ${isSpeaking ? 'border-primary shadow-[0_0_15px_rgba(var(--primary),0.3)]' : 'border-transparent'}`}>
            <div className="w-16 h-16 rounded-full bg-gray-700 flex items-center justify-center text-xl font-bold mb-2">
                {participant.name?.charAt(0) || '?'}
            </div>
            <p className="text-sm font-medium text-white max-w-[100px] truncate text-center">
                {participant.name}
            </p>
            <span className="text-xs text-gray-400 mt-1 capitalize">{role}</span>
        </div>
    );
};

export default function SpaceRoom({ spaceId, onLeave }) {
    const { currentSpace, roomToken, role, leaveRoom } = useSpacesStore();
    const [livekitWsUrl] = useState(import.meta.env.VITE_LIVEKIT_WS_URL || 'ws://localhost:7880');

    const handleLeave = async () => {
        try {
            await spacesAPI.leaveSpace(spaceId);
        } catch (e) {
            console.error('Failed to leave space via API', e);
        }
        leaveRoom();
        if (onLeave) onLeave();
    };

    const handleEndSpace = async () => {
        if (confirm('Are you sure you want to end this space for everyone?')) {
            try {
                await spacesAPI.endSpace(spaceId);
                leaveRoom();
                if (onLeave) onLeave();
            } catch (e) {
                console.error("Failed to end space", e);
            }
        }
    };

    const raiseHand = async () => {
        try {
            await spacesAPI.raiseHand(spaceId);
            alert("Hand raised!");
        } catch (e) {
            console.error('Hand raise failed', e);
        }
    };

    if (!roomToken || !currentSpace) {
        return <div className="text-white p-6">Connecting to space...</div>;
    }

    return (
        <LiveKitRoom
            video={false}
            audio={role === 'host' || role === 'speaker'}
            token={roomToken}
            serverUrl={livekitWsUrl}
            onDisconnected={handleLeave}
            className="w-full flex justify-center h-full bg-[#0a0a0a]"
        >
            <RoomAudioRenderer />
            
            <div className="max-w-4xl w-full p-6 flex flex-col h-full">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-white">{currentSpace.title}</h1>
                        <p className="text-sm text-gray-400 mt-1">{currentSpace.description}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Badge className="bg-red-500/20 text-red-500 animate-pulse border-red-500/30">
                            LIVE
                        </Badge>
                        <span className="text-gray-400 text-sm flex items-center gap-1">
                            <Users className="w-4 h-4" />
                        </span>
                    </div>
                </div>

                {/* Participants Grid */}
                <div className="flex-1 overflow-y-auto mb-6">
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                        <ParticipantsGrid />
                    </div>
                </div>

                {/* Controls Footer */}
                <div className="bg-[#1c1c1e] rounded-2xl p-4 flex items-center justify-between border border-white/5">
                    <div className="flex gap-3">
                        {/* Mic Control - Only visible to host/speakers using LiveKit native TrackToggle */}
                        {(role === 'host' || role === 'speaker') && (
                            <TrackToggle source="microphone" className="p-3 bg-gray-800 hover:bg-gray-700 rounded-full text-white transition-colors">
                            </TrackToggle>
                        )}
                        
                        {/* Request to speak - Only for listeners */}
                        {role === 'listener' && (
                            <button 
                                onClick={raiseHand}
                                className="p-3 bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 rounded-full transition-colors flex items-center gap-2 px-5"
                            >
                                <Hand className="w-5 h-5" />
                                <span className="font-medium text-sm">Request to Speak</span>
                            </button>
                        )}
                    </div>

                    <div className="flex gap-3">
                        {role === 'host' && (
                            <button 
                                onClick={handleEndSpace}
                                className="px-5 py-2.5 bg-red-500/20 text-red-500 font-medium rounded-xl hover:bg-red-500/30 transition-colors"
                            >
                                End Space
                            </button>
                        )}
                        
                        <DisconnectButton className="px-5 py-2.5 bg-gray-800 text-white font-medium rounded-xl hover:bg-gray-700 transition-colors flex items-center gap-2">
                            <LogOut className="w-4 h-4" />
                            Leave Quietly
                        </DisconnectButton>
                    </div>
                </div>
            </div>
        </LiveKitRoom>
    );
}

const ParticipantsGrid = () => {
    const participants = useParticipants();
    return (
        <ParticipantLoop participants={participants}>
            {(participant) => <ParticipantTile participant={participant} />}
        </ParticipantLoop>
    );
};

// Reusable mini component
const Badge = ({ children, className }) => (
    <span className={`px-2 py-1 rounded text-xs font-semibold ${className}`}>
        {children}
    </span>
);
