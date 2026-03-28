import api from '@/lib/axios';

export const communityService = {
  getCommunities: async (page = 1, limit = 10, search = '') => {
    try {
      const response = await api.get('/admin/communities', {
        params: { page, limit, search }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching communities:', error);
      return { communities: [], total: 0 };
    }
  },

  createCommunity: async (data) => {
    try {
      const response = await api.post('/admin/communities', data);
      return response.data;
    } catch (error) {
      console.error('Error creating community:', error);
      throw error;
    }
  },

  deleteCommunity: async (id) => {
    try {
      const response = await api.delete(`/admin/communities/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting community:', error);
      throw error;
    }
  }
};
