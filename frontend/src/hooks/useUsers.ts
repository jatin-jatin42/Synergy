import { useState, useCallback } from 'react';
import { userService } from '@/services/user.service';
import type { User, UserStats } from '@/types/user.types';

export function useUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<UserStats>({
    totalUsers: 0,
    activeProjects: 0,
    numberOfTeams: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Helper to normalize API errors
  const getErrMsg = (err: any) =>
    err?.response?.data?.msg || err?.message || 'Unexpected error';

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await userService.getAll();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(getErrMsg(err) || 'Failed to load users');
    } finally {
      // Microtask to smooth loading toggle in Strict Mode
      Promise.resolve().then(() => setLoading(false));
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const data = await userService.getStats();
      // Guard against malformed payloads
      setStats({
        totalUsers: Number(data?.totalUsers) || 0,
        activeProjects: Number(data?.activeProjects) || 0,
        numberOfTeams: Number(data?.numberOfTeams) || 0,
      });
    } catch (err: any) {
      // Keep silent in UI, but useful in console
      // eslint-disable-next-line no-console
      console.error('Failed to load stats:', getErrMsg(err));
    }
  }, []);

  const createUser = useCallback(
    async (userData: Partial<User>) => {
      try {
        setError('');
        await userService.create(userData);
        await fetchUsers();
        return true;
      } catch (err: any) {
        setError(getErrMsg(err) || 'Failed to create user');
        return false;
      }
    },
    [fetchUsers]
  );

  const updateUser = useCallback(
    async (id: string, userData: Partial<User>) => {
      try {
        setError('');
        await userService.update(id, userData);
        await fetchUsers();
        return true;
      } catch (err: any) {
        setError(getErrMsg(err) || 'Failed to update user');
        return false;
      }
    },
    [fetchUsers]
  );

  // const deleteUser = useCallback(
  //   async (id: string) => {
  //     try {
  //       setError('');
  //       await userService.delete(id);
  //       await fetchUsers();
  //       return true;
  //     } catch (err: any) {
  //       setError(getErrMsg(err) || 'Failed to delete user');
  //       return false;
  //     }
  //   },
  //   [fetchUsers]
  // );

  const promoteUser = useCallback(
    async (id: string) => {
      try {
        setError('');
        await userService.promote(id);
        await fetchUsers();
        return true;
      } catch (err: any) {
        setError(getErrMsg(err) || 'Failed to promote user');
        return false;
      }
    },
    [fetchUsers]
  );

  const deactivateUser = useCallback(
    async (id: string) => {
      try {
        setError('');
        await userService.deactivate(id);
        await fetchUsers();
        return true;
      } catch (err: any) {
        setError(getErrMsg(err) || 'Failed to deactivate user');
        return false;
      }
    },
    [fetchUsers]
  );

  const activateUser = useCallback(
    async (id: string) => {
      try {
        setError('');
        await userService.activate(id);
        await fetchUsers();
        return true;
      } catch (err: any) {
        setError(getErrMsg(err) || 'Failed to activate user');
        return false;
      }
    },
    [fetchUsers]
  );

  return {
    users,
    stats,
    loading,
    error,
    setError,
    fetchUsers,
    fetchStats,
    createUser,
    updateUser,
    // deleteUser,
    promoteUser,
    deactivateUser,
    activateUser,
  };
}
