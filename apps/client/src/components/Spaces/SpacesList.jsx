import React, { useEffect, useState } from 'react';
import { spacesAPI } from '../../services/spacesAPI';
import useSpacesStore from '../../store/useSpacesStore';
import { Mic, Radio, Plus } from 'lucide-react';

export default function SpacesList({ onJoin }) {
    const { spaces, setSpaces, joinRoomInfo } = useSpacesStore();
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchSpaces = async () => {
            try {
                const data = await spacesAPI.getAllSpaces();
                const validArray = Array.isArray(data) ? data : (Array.isArray(data?.spaces) ? data.spaces : (Array.isArray(data?.data) ? data.data : []));
                setSpaces(validArray);
            } catch (error) {
                console.error("Failed to fetch spaces", error);
            } finally {
                setLoading(false);
            }
        };
        fetchSpaces();
        // Poll every 30s for new spaces
        const int = setInterval(fetchSpaces, 30000);
        return () => clearInterval(int);
    }, [setSpaces]);

    const handleJoin = async (space) => {
        try {
            const result = await spacesAPI.joinSpace(space.id);
            if (result.token) {
                // Connect to LiveKit via store state
                joinRoomInfo(space, result.token, result.role);
                if (onJoin) onJoin(space.id);
            }
        } catch (error) {
            alert(error.response?.data?.error || "Failed to join space");
        }
    };

    const handleCreate = async () => {
        const title = prompt("Enter space title:");
        if (!title) return;
        try {
            const result = await spacesAPI.createSpace({ title, description: "Live audio discussion" });
            if (result && result.token) {
                joinRoomInfo(result, result.token, 'host');
                if (onJoin) onJoin(result.id);
            }
        } catch (error) {
            alert("Failed to create space");
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-400 animate-pulse">Scanning live spaces...</div>;

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
            <div className="flex justify-between flex-col md:flex-row mb-8 gap-4 border-b border-white/10 pb-6">
                <div>
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-blue-500 flex items-center gap-3">
                        <Radio className="w-8 h-8 text-purple-500" /> Live Spaces
                    </h1>
                    <p className="text-gray-400 mt-2">Join live audio conversations happening right now.</p>
                </div>
                <div>
                    <button 
                        onClick={handleCreate}
                        className="bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 px-6 rounded-full shadow-lg shadow-purple-900/50 transition-all flex items-center gap-2"
                    >
                        <Plus className="w-5 h-5" /> Start a Space
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {!spaces || spaces.length === 0 ? (
                    <div className="col-span-full py-16 text-center bg-[#151515] rounded-3xl border border-white/5">
                        <Mic className="w-16 h-16 text-gray-600 mx-auto mb-4 opacity-50" />
                        <h3 className="text-xl font-semibold text-gray-300">No active spaces</h3>
                        <p className="text-gray-500 mt-2">Be the first to start a conversation today.</p>
                    </div>
                ) : (
                    spaces.map((space) => (
                        <div 
                            key={space.id} 
                            onClick={() => handleJoin(space)}
                            className="bg-[#1a1a1c] border border-white/10 hover:border-purple-500/50 rounded-2xl p-6 cursor-pointer transition-all hover:-translate-y-1 hover:shadow-[0_10px_30px_rgba(168,85,247,0.15)] group relative overflow-hidden"
                        >
                            {/* Live Indicator */}
                            {space.status === 'active' && (
                                <div className="absolute top-5 right-5 flex items-center gap-2 bg-red-500/10 text-red-500 border border-red-500/20 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider backdrop-blur-md">
                                    <div className="w-2 h-2 rounded-full bg-red-500 animate-ping absolute" />
                                    <div className="w-2 h-2 rounded-full bg-red-500 ml-1" />
                                    Live
                                </div>
                            )}

                            <h3 className="text-xl font-bold text-white mb-2 max-w-[80%] line-clamp-2 leading-tight">
                                {space.title}
                            </h3>
                            
                            <p className="text-gray-400 text-sm mb-6 line-clamp-2 h-10">
                                {space.description || "Join in to listen to the discussion..."}
                            </p>

                            <div className="flex items-center justify-between mt-auto">
                                <div className="flex -space-x-3">
                                    {/* Show host avatar */}
                                    <div className="w-10 h-10 rounded-full border-2 border-[#1a1a1c] bg-purple-900 flex items-center justify-center relative z-10">
                                        {space.host?.profile?.avatar ? (
                                            <img src={space.host.profile.avatar} alt="host" className="w-full h-full rounded-full object-cover" />
                                        ) : (
                                            <span className="text-white text-xs font-bold">{space.host?.email?.charAt(0).toUpperCase()}</span>
                                        )}
                                    </div>
                                    
                                    {/* Dummy listeners stacking effect */}
                                    <div className="w-10 h-10 rounded-full border-2 border-[#1a1a1c] bg-gray-700 flex items-center justify-center relative z-0">
                                        <Mic className="w-4 h-4 text-gray-400" />
                                    </div>
                                    <div className="w-10 h-10 rounded-full border-2 border-[#1a1a1c] bg-gray-800 flex items-center justify-center relative -z-10">
                                        <span className="text-xs text-gray-400">+{space._count?.participants || 0}</span>
                                    </div>
                                </div>

                                <div className="group-hover:bg-purple-600 p-3 rounded-full bg-white/5 transition-colors">
                                    <svg className="w-5 h-5 text-white transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                    </svg>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
