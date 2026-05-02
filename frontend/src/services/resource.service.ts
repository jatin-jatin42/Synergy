// src/services/resource.service.ts
import api from './api';
import type {
  LearningResource,
  LearningResourceFilters,
  CreateLearningResourcePayload,
  ToolResource,
  ToolResourceFilters,
  CreateToolResourcePayload
} from '../types/resource.types';

export const resourceService = {
  // =========================================================
  // Learning Resources
  // =========================================================

  getLearningResources: async (filters: LearningResourceFilters = {}) => {
    const params = new URLSearchParams();
    
    if (filters.page) params.append('page', filters.page.toString());
    if (filters.limit) params.append('limit', filters.limit.toString());
    if (filters.sort) params.append('sort', filters.sort); // ADDED
    
    if (filters.category && filters.category !== 'All Categories') params.append('category', filters.category);
    if (filters.difficulty && filters.difficulty !== 'All Levels') params.append('difficulty', filters.difficulty);
    if (filters.search) params.append('search', filters.search);

    const response = await api.get<LearningResource[]>(`/resources/learning?${params.toString()}`);
    return response.data;
  },

  getLearningResourceById: async (id: string) => {
    const response = await api.get<LearningResource>(`/resources/learning/${id}`);
    return response.data;
  },

  createLearningResource: async (data: CreateLearningResourcePayload) => {
    const response = await api.post<LearningResource>('/resources/learning', data);
    return response.data;
  },

  updateLearningResource: async (id: string, data: Partial<CreateLearningResourcePayload>) => {
    const response = await api.put<LearningResource>(`/resources/learning/${id}`, data);
    return response.data;
  },

  deleteLearningResource: async (id: string) => {
    const response = await api.delete<{ msg: string }>(`/resources/learning/${id}`);
    return response.data;
  },

  likeLearningResource: async (id: string) => {
    const response = await api.post<{ likes: number; likedBy: string[] }>(`/resources/learning/${id}/like`);
    return response.data;
  },

  trackLearningView: async (id: string) => {
    const response = await api.patch<{ views: number; viewed: boolean }>(`/resources/learning/${id}/view`);
    return response.data;
  },

  // =========================================================
  // Tool & Tech Resources
  // =========================================================

  getAllTools: async (filters: ToolResourceFilters = {}) => {
    const params = new URLSearchParams();
    
    if (filters.page) params.append('page', filters.page.toString());
    if (filters.limit) params.append('limit', filters.limit.toString());
    if (filters.sort) params.append('sort', filters.sort); // ADDED

    if (filters.category && filters.category !== 'All Categories') params.append('category', filters.category);
    if (filters.pricing) params.append('pricing', filters.pricing);
    if (filters.search) params.append('search', filters.search);

    const response = await api.get<ToolResource[]>(`/resources/tools-tech?${params.toString()}`);
    return response.data;
  },

  getToolById: async (id: string) => {
    const response = await api.get<ToolResource>(`/resources/tools-tech/${id}`);
    return response.data;
  },

  createTool: async (data: CreateToolResourcePayload) => {
    const response = await api.post<ToolResource>('/resources/tools-tech', data);
    return response.data;
  },

  updateTool: async (id: string, data: Partial<CreateToolResourcePayload>) => {
    const response = await api.put<ToolResource>(`/resources/tools-tech/${id}`, data);
    return response.data;
  },

  deleteTool: async (id: string) => {
    const response = await api.delete<{ msg: string }>(`/resources/tools-tech/${id}`);
    return response.data;
  },

  // Aliases for backward compatibility
  getToolResources: async (filters: ToolResourceFilters = {}) => {
    return resourceService.getAllTools(filters);
  },

  getToolResourceById: async (id: string) => {
    return resourceService.getToolById(id);
  },

  createToolResource: async (data: CreateToolResourcePayload) => {
    return resourceService.createTool(data);
  },

  updateToolResource: async (id: string, data: Partial<CreateToolResourcePayload>) => {
    return resourceService.updateTool(id, data);
  },

  deleteToolResource: async (id: string) => {
    return resourceService.deleteTool(id);
  }
};