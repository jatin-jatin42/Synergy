import api from './api';
import type { Team } from '../types/user.types';

export const teamService = {
  getAll: async (): Promise<Team[]> => {
    const response = await api.get('/teams');
    return response.data.teams || response.data;
  },

  // Alias for compatibility
  getTeams: async (): Promise<Team[]> => {
    return teamService.getAll();
  },

  create: async (teamData: Partial<Team>): Promise<Team> => {
    const response = await api.post('/teams', teamData);
    return response.data;
  },

  update: async (id: string, teamData: Partial<Team>): Promise<Team> => {
    const response = await api.patch(`/teams/${id}`, teamData);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/teams/${id}`);
  },
};
