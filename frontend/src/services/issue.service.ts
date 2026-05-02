import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('synergy_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export interface CreateIssuePayload {
  title: string;
  description?: string;
  issueType: 'BUG' | 'TASK' | 'STORY' | 'EPIC';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  assignedToTeam: string;
}

export interface UpdateIssuePayload {
  title?: string;
  description?: string;
  issueType?: 'BUG' | 'TASK' | 'STORY' | 'EPIC';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status?: 'OPEN' | 'IN_PROGRESS' | 'REVIEW' | 'BLOCKED' | 'RESOLVED' | 'CLOSED';
  assignedToTeam?: string;
}

export interface CommentPayload {
  comment: string;
}

export interface Team {
  _id: string;
  id: string;
  name: string;
  managerId: string;
  managerName: string;
  memberCount?: number;
  members?: any[];
}

export const issueService = {
  getAllTeams: async (): Promise<{ success: boolean; data: Team[] }> => {
    const res = await api.get('/users/teams');
    return { success: res.data.success ?? true, data: res.data.data ?? res.data };
  },

  getAllIssues: async () => {
    const res = await api.get('/issues');
    return res.data;
  },

  // Get single issue by ID
  getIssueById: async (issueId: string) => {
    try {
      const response = await api.get(`/issues/${issueId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching issue:', error);
      throw error;
    }
  },

  // Create new issue with attachments
  createIssue: async (payload: FormData | CreateIssuePayload) => {
    const config = payload instanceof FormData 
      ? { headers: { 'Content-Type': 'multipart/form-data' } }
      : {};
    
    const res = await api.post('/issues', payload, config);
    return res.data;
  },

  // Update issue
  updateIssue: async (issueId: string, payload: UpdateIssuePayload) => {
    try {
      const response = await api.patch(`/issues/${issueId}`, payload);
      return response.data;
    } catch (error) {
      console.error('Error updating issue:', error);
      throw error;
    }
  },

  // Delete issue
  deleteIssue: async (issueId: string) => {
    try {
      const response = await api.delete(`/issues/${issueId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting issue:', error);
      throw error;
    }
  },

  // Add comment to issue
  addComment: async (issueId: string, payload: CommentPayload) => {
    try {
      const response = await api.post(`/issues/${issueId}/comments`, payload);
      return response.data;
    } catch (error) {
      console.error('Error adding comment:', error);
      throw error;
    }
  },

  // Delete comment from issue
  deleteComment: async (issueId: string, commentId: string) => {
    try {
      const response = await api.delete(`/issues/${issueId}/comments/${commentId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting comment:', error);
      throw error;
    }
  },

  // Delete attachment from issue
  deleteAttachment: async (issueId: string, attachmentId: string) => {
    try {
      const response = await api.delete(`/issues/${issueId}/attachments/${attachmentId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting attachment:', error);
      throw error;
    }
  },
};

export default issueService;