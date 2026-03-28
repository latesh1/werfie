import api from '@/lib/api';

export const spacesAPI = {
    getAllSpaces: async () => {
        const { data } = await api.get('/api/spaces');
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
    raiseHand: async (spaceId) => {
        const { data } = await api.post(`/api/spaces/${spaceId}/raise-hand`);
        return data?.data ?? data;
    }
};
