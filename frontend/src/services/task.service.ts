import api from './api';
import type { Task, CreateTaskPayload, UpdateTaskPayload } from '../types/task.types';

export const taskService = {
  // Get all tasks
  getTasks: async (projectId?: string) => {
    const params = projectId ? { projectId } : {};
    const response = await api.get<Task[]>('/tasks', { params });
    return response.data;
  },

  // Get a single task by ID
  getTaskById: async (id: string) => {
    const response = await api.get<Task>(`/tasks/${id}`);
    return response.data;
  },

  // Create a new task
  createTask: async (data: CreateTaskPayload) => {
    const response = await api.post<Task>('/tasks', data);
    return response.data;
  },

  // Update a task
  updateTask: async (id: string, data: UpdateTaskPayload) => {
    const response = await api.put<Task>(`/tasks/${id}`, data);
    return response.data;
  },

  // Delete a task
  deleteTask: async (id: string) => {
    const response = await api.delete<{ msg: string }>(`/tasks/${id}`);
    return response.data;
  },
};