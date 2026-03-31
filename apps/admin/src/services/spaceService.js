import api from '@/lib/axios';

export const spaceService = {
    getAllSpaces: async (status = 'all') => {
        const { data } = await api.get(`/admin/spaces?status=${status}`);
        return data?.data || data || [];
    },

    scheduleSpace: async (spaceData) => {
        const { data } = await api.post('/admin/spaces', spaceData);
        return data?.data || data;
    },

    cancelSpace: async (spaceId) => {
        const { data } = await api.put(`/admin/spaces/${spaceId}/cancel`);
        return data;
    },

    deleteSpace: async (spaceId) => {
        // Admin calls its own DELETE route for hard delete
        const { data } = await api.delete(`/admin/spaces/${spaceId}`);
        return data;
    }
};
