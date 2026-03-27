import api from '@/lib/axios';

export const spaceService = {
    getAllSpaces: async () => {
        const { data } = await api.get('/admin/spaces');
        return data?.data || data || [];
    },

    cancelSpace: async (spaceId) => {
        const { data } = await api.put(`/admin/spaces/${spaceId}/cancel`);
        return data;
    },

    deleteSpace: async (spaceId) => {
        const { data } = await api.delete(`/api/spaces/${spaceId}`);
        return data;
    }
};
