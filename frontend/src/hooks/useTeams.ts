import { useState, useCallback, useEffect } from 'react';
import { teamService } from '../services/team.service';
import type { Team } from '../types/user.types';

export const useTeams = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTeams = useCallback(async () => {
    setLoading(true);
    try {
      const data = await teamService.getAll();
      setTeams(data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch teams');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchTeams();
  }, [fetchTeams]);

  const createTeam = async (teamData: Partial<Team>) => {
    try {
      const newTeam = await teamService.create(teamData);
      setTeams((prev) => [...prev, newTeam]);
      return newTeam;
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const updateTeam = async (id: string, teamData: Partial<Team>) => {
    try {
      const updatedTeam = await teamService.update(id, teamData);
      setTeams((prev) => prev.map((t) => (t._id === id ? updatedTeam : t)));
      return updatedTeam;
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const deleteTeam = async (id: string) => {
    try {
      await teamService.delete(id);
      setTeams((prev) => prev.filter((t) => t._id !== id));
      return true;
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  return {
    teams,
    loading,
    error,
    fetchTeams,
    createTeam,
    updateTeam,
    deleteTeam
  };
};