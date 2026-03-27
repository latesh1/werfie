import React from 'react';
import SpacesList from '../components/Spaces/SpacesList';
import SpaceRoom from '../components/Spaces/SpaceRoom';
import useSpacesStore from '../store/useSpacesStore';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Spaces() {
    const navigate = useNavigate();
    const { currentSpace, roomToken } = useSpacesStore();

    return (
        <div className="flex flex-col h-full bg-[#0a0a0a] min-h-screen text-white">
            {/* Header */}
            {!currentSpace && (
                <div className="sticky top-0 z-10 flex items-center gap-4 px-4 py-3 bg-[#0a0a0a]/80 backdrop-blur-md border-b border-white/5">
                    <div onClick={() => navigate(-1)} className="cursor-pointer hover:bg-white/10 p-2 rounded-full transition">
                        <ArrowLeft className="w-5 h-5 text-gray-300" />
                    </div>
                    <div className="flex-1">
                        <h1 className="text-xl font-bold">Audio Spaces</h1>
                    </div>
                </div>
            )}

            {/* Container */}
            <div className="flex-1 relative">
                {currentSpace && roomToken ? (
                    <SpaceRoom spaceId={currentSpace.id} />
                ) : (
                    <SpacesList />
                )}
            </div>
        </div>
    );
}
