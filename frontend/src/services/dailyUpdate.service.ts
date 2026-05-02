import api from './api';
import type { DailyUpdate, CreateDailyUpdatePayload, UpdateDailyUpdatePayload, ReviewDailyUpdatePayload } from '../types/dailyUpdate.types';

export const dailyUpdateService = {
  // Get updates with Pagination & Filtering
  getUpdates: async (params: { 
    page?: number; 
    limit?: number; 
    projectId?: string; 
    status?: string;
    startDate?: string;
    endDate?: string;
    employeeId?: string;
  } = {}) => {
    const response = await api.get<{ data: DailyUpdate[]; pagination: any }>('/daily-updates', { params });
    return response.data;
  },

  // Get single update by ID
  getUpdateById: async (id: string) => {
    const response = await api.get<DailyUpdate>(`/daily-updates/${id}`);
    return response.data;
  },

  // Create update (Creates DRAFT)
  createUpdate: async (data: CreateDailyUpdatePayload) => {
    const response = await api.post<DailyUpdate>('/daily-updates', data);
    return response.data;
  },

  // Update details or Submit (Change status)
  updateUpdate: async (id: string, data: UpdateDailyUpdatePayload) => {
    const response = await api.put<DailyUpdate>(`/daily-updates/${id}`, data);
    return response.data;
  },

  // Review update (Managers)
  reviewUpdate: async (id: string, data: ReviewDailyUpdatePayload) => {
    const response = await api.patch<DailyUpdate>(`/daily-updates/${id}/review`, data);
    return response.data;
  },

  // Delete update (Draft only)
  deleteUpdate: async (id: string) => {
    const response = await api.delete<{ msg: string }>(`/daily-updates/${id}`);
    return response.data;
  }
};