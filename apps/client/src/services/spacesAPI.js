import api from '@/lib/api';

export const spacesAPI = {
    getAllSpaces: async () => {
        // Request all spaces (live, scheduled, and finished) so they can be filtered locally
        const { data } = await api.get('/api/spaces?status=all');
        return data?.data ?? data ?? [];
    },
    createSpace: async (spaceData) => {
        const { data } = await api.post('/api/spaces', spaceData);
        return data?.data ?? data;
    },
    joinSpace: async (spaceId) => {
        const { data } = await api.post(`/api/spaces/${spaceId}/join`);
        return data?.data ?? data;
    },
    leaveSpace: async (spaceId) => {
        const { data } = await api.post(`/api/spaces/${spaceId}/leave`);
        return data?.data ?? data;
    },
    endSpace: async (spaceId) => {
        const { data } = await api.post(`/api/spaces/${spaceId}/end`);
        return data?.data ?? data;
    },
    deleteSpace: async (spaceId) => {
        const { data } = await api.delete(`/api/spaces/${spaceId}`);
        return data?.data ?? data;
    },
    raiseHand: async (spaceId) => {
        const { data } = await api.post(`/api/spaces/${spaceId}/raise-hand`);
        return data?.data ?? data;
    },
    lowerHand: async (spaceId) => {
        const { data } = await api.delete(`/api/spaces/${spaceId}/raise-hand`);
        return data?.data ?? data;
    },
    getRaisedHands: async (spaceId) => {
        const { data } = await api.get(`/api/spaces/${spaceId}/raised-hands`);
        return data?.data ?? data ?? [];
    },
    promoteUser: async (spaceId, userId) => {
        const { data } = await api.post(`/api/spaces/${spaceId}/promote`, { userId });
        return data?.data ?? data;
    },
    demoteUser: async (spaceId, userId) => {
        const { data } = await api.post(`/api/spaces/${spaceId}/demote`, { userId });
        return data?.data ?? data;
    },
    kickUser: async (spaceId, userId) => {
        const { data } = await api.post(`/api/spaces/${spaceId}/kick`, { userId });
        return data?.data ?? data;
    }
};
