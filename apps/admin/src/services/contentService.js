import api from '@/lib/axios';

export const getPosts = async (filter = 'all', page = 1, limit = 50) => {
    try {
        const response = await api.get('/admin/posts', {
            params: { filter, page, limit }
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching posts:', error);
        return { posts: [], pagination: { total: 0, page: 1, limit: 50, totalPages: 0 } };
    }
};

export const deletePost = async (postId) => {
    try {
        const response = await api.delete('/admin/posts', {
            params: { id: postId }
        });
        return response.data;
    } catch (error) {
        console.error('Error deleting post:', error);
        throw error;
    }
};

export const hidePost = async (postId) => {
    try {
        // Assuming we might want a patch route for status later
        const response = await api.patch(`/admin/posts/${postId}/status`, { status: 'hidden' });
        return response.data;
    } catch (error) {
        console.error('Error hiding post:', error);
        return { success: false };
    }
};

export const getReports = async (params = {}) => {
    try {
        const response = await api.get('/admin/reports', { params });
        return response.data;
    } catch (error) {
        console.error('Error fetching reports:', error);
        return [];
    }
};

export const updateReportStatus = async (reportId, status) => {
    try {
        const response = await api.patch(`/admin/reports/${reportId}`, { status });
        return response.data;
    } catch (error) {
        console.error('Error updating report status:', error);
        return { success: false };
    }
};

export const banUserAndHidePosts = async (userId) => {
    try {
        const response = await api.post(`/admin/users/${userId}/ban`);
        return response.data;
    } catch (error) {
        console.error('Error banning user:', error);
        throw error;
    }
};

export const banUser = async (userId, days) => {
    try {
        const response = await api.post(`/admin/users/${userId}/ban`, { days });
        return response.data;
    } catch (error) {
        console.error('Error temporarily banning user:', error);
        throw error;
    }
};

export const deleteUser = async (userId) => {
    try {
        const response = await api.delete(`/admin/users/${userId}`);
        return response.data;
    } catch (error) {
        console.error('Error deleting user:', error);
        throw error;
    }
};

export const getAppeals = async (params = {}) => {
    try {
        const response = await api.get('/admin/appeals', { params });
        return response.data;
    } catch (error) {
        console.error('Error fetching appeals:', error);
        return [];
    }
};

export const updateAppealStatus = async (appealId, status) => {
    try {
        const response = await api.patch(`/admin/appeals/${appealId}`, { status });
        return response.data;
    } catch (error) {
        console.error('Error updating appeal status:', error);
        throw error;
    }
};
