import api from './api';
import type { Project, CreateProjectPayload, UpdateProjectPayload } from '../types/project.types';

export const projectService = {
  // Get all projects
  getProjects: async () => {
    const response = await api.get<Project[]>('/projects');
    return response.data;
  },

  // Get single project (Includes customFieldDefinitions)
  getProjectById: async (id: string) => {
    const response = await api.get<Project>(`/projects/${id}`);
    return response.data;
  },

  // Create project (Admin only)
  createProject: async (data: CreateProjectPayload) => {
    const response = await api.post<Project>('/projects', data);
    return response.data;
  },

  // Update project
  updateProject: async (id: string, data: UpdateProjectPayload) => {
    const response = await api.put<Project>(`/projects/${id}`, data);
    return response.data;
  },

  // Delete project (Admin only)
  deleteProject: async (id: string) => {
    const response = await api.delete<{ msg: string }>(`/projects/${id}`);
    return response.data;
  }
};