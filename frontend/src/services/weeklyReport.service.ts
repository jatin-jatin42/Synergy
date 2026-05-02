import api from './api';
import type { WeeklyReport, CreateWeeklyReportPayload, UpdateWeeklyReportPayload } from '../types/weeklyReport.types';

export const weeklyReportService = {
  // Updated: Returns { data, pagination } matches backend changes
  getAll: async (params: {
    page?: number;
    limit?: number;
    projectId?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
  } = {}) => {
    const response = await api.get<{ data: WeeklyReport[]; pagination: any }>('/weekly-reports', { params });
    return response.data;
  },

  // Get single report
  getById: async (id: string) => {
    const response = await api.get<WeeklyReport>(`/weekly-reports/${id}`);
    return response.data;
  },

  // Create report (Manager only)
  create: async (data: CreateWeeklyReportPayload) => {
    const response = await api.post<WeeklyReport>('/weekly-reports', data);
    return response.data;
  },

  // Update report (Manager only, DRAFT only)
  update: async (id: string, data: UpdateWeeklyReportPayload) => {
    const response = await api.put<WeeklyReport>(`/weekly-reports/${id}`, data);
    return response.data;
  },

  // Delete report (Admin any, Manager DRAFT only)
  delete: async (id: string) => {
    const response = await api.delete<{ msg: string }>(`/weekly-reports/${id}`);
    return response.data;
  },

  // Review report (Admin only - Approve/Reject)
  review: async (id: string, data: { status: 'APPROVED' | 'REJECTED'; adminComment?: string }) => {
    const response = await api.patch<WeeklyReport>(`/weekly-reports/${id}/review`, data);
    return response.data;
  }
};