import { create } from 'zustand';

const useSpacesStore = create((set) => ({
    // Global list
    spaces: [],
    loadingSpaces: false,
    
    // Active Room State
    currentSpace: null,
    participants: [],
    activeSpeakers: [],
    connectionState: 'disconnected',
    roomToken: null,
    role: null,
    
    // Actions
    setSpaces: (spaces) => set({ spaces }),
    setLoadingSpaces: (loading) => set({ loadingSpaces: loading }),
    
    // Room Actions
    joinRoomInfo: (space, token, role) => set({ 
        currentSpace: space, 
        roomToken: token, 
        role: role,
        connectionState: 'connecting'
    }),
    
    setConnectionState: (state) => set({ connectionState: state }),
    
    updateParticipants: (participants) => set({ participants }),
    
    setActiveSpeakers: (speakers) => set({ activeSpeakers: speakers }),
    
    leaveRoom: () => set({
        currentSpace: null,
        roomToken: null,
        role: null,
        participants: [],
        activeSpeakers: [],
        connectionState: 'disconnected'
    })
}));

export default useSpacesStore;
