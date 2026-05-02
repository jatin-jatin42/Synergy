import api from './api';
import type { User, UserFilters, UserStats } from '@/types/user.types';

export const userService = {
  // Backend returns { users: [...] }
  getAll: async (filters?: UserFilters): Promise<User[]> => {
    // We handle the response structure here
    const response = await api.get('/users', { params: filters });
    // Safety check: returns empty array if data.data is undefined
    return response.data.data || []; 
  },

  getById: async (id: string): Promise<User> => {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },

  // Note: Creating users is usually done via Auth Register, not a user endpoint
  create: async (userData: Partial<User>): Promise<User> => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  update: async (id: string, userData: Partial<User>): Promise<User> => {
    const response = await api.patch(`/users/${id}`, userData);
    return response.data.user || response.data;
  },

  promote: async (id: string): Promise<User> => {
    const response = await api.patch(`/users/${id}/promote`);
    return response.data.user;
  },

  deactivate: async (id: string): Promise<User> => {
    const response = await api.patch(`/users/${id}/deactivate`);
    return response.data.user;
  },

  activate: async (id: string): Promise<User> => {
    const response = await api.patch(`/users/${id}/activate`);
    return response.data.user;
  },

  getStats: async (): Promise<UserStats> => {
    const response = await api.get('/users/stats');
    return response.data;
  },
};