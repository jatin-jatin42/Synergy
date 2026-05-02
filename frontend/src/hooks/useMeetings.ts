// src/hooks/useMeetings.ts
import { useState, useCallback, useEffect } from 'react';
import { meetingService } from '../services/meeting.service';
import { userService } from '../services/user.service';
import type { Meeting, MeetingFormData } from '../types/meeting.types';

interface User {
  _id?: string;
  id?: string;
  name: string;
  email: string;
}

export function useMeetings() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // ✅ Fetch all meetings and users
  const fetchMeetings = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const [meetingsData, usersData] = await Promise.all([
        meetingService.getAll(),
        userService.getAll(),
      ]);

      setMeetings(meetingsData);
      setUsers(usersData);
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || 'Failed to load meetings';
      console.error('Fetch error:', err);
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  // ✅ Initial load
  useEffect(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  // ✅ Create meeting
  const createMeeting = useCallback(
    async (meetingData: MeetingFormData) => {
      try {
        setError('');
        console.log('Creating meeting with data:', meetingData);

        const newMeeting = await meetingService.create(meetingData);
        console.log('Meeting created:', newMeeting);

        // ✅ Add new meeting to state
        setMeetings((prev) => [newMeeting, ...prev]);
        return true;
      } catch (err: any) {
        const errorMsg = err.response?.data?.message || err.message || 'Failed to create meeting';
        console.error('Create error:', err);
        setError(errorMsg);
        return false;
      }
    },
    []
  );

  // ✅ Update meeting
  const updateMeeting = useCallback(
    async (id: string, meetingData: Partial<MeetingFormData>) => {
      try {
        setError('');
        console.log('Updating meeting:', id, meetingData);

        const updatedMeeting = await meetingService.update(id, meetingData);
        console.log('Meeting updated:', updatedMeeting);

        // ✅ Update meeting in state
        setMeetings((prev) =>
          prev.map((m) => (m._id === id || m.id === id ? updatedMeeting : m))
        );
        return true;
      } catch (err: any) {
        const errorMsg = err.response?.data?.message || err.message || 'Failed to update meeting';
        console.error('Update error:', err);
        setError(errorMsg);
        return false;
      }
    },
    []
  );

  // ✅ Delete meeting
  const deleteMeeting = useCallback(
    async (id: string) => {
      try {
        setError('');
        console.log('Deleting meeting:', id);

        await meetingService.delete(id);
        console.log('Meeting deleted');

        // ✅ Remove meeting from state
        setMeetings((prev) => prev.filter((m) => m._id !== id && m.id !== id));
        return true;
      } catch (err: any) {
        const errorMsg = err.response?.data?.message || err.message || 'Failed to delete meeting';
        console.error('Delete error:', err);
        setError(errorMsg);
        return false;
      }
    },
    []
  );

  // ✅ Get upcoming meetings
  const getUpcomingMeetings = useCallback(async (limit: number = 10) => {
    try {
      setError('');
      const upcomingMeetings = await meetingService.getUpcoming(limit);
      return upcomingMeetings;
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || 'Failed to fetch upcoming meetings';
      console.error('Get upcoming error:', err);
      setError(errorMsg);
      return [];
    }
  }, []);

  // ✅ Get monthly meetings
  const getMonthlyMeetings = useCallback(async (year: number, month: number) => {
    try {
      setError('');
      const monthlyMeetings = await meetingService.getMonthly(year, month);
      return monthlyMeetings;
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || 'Failed to fetch monthly meetings';
      console.error('Get monthly error:', err);
      setError(errorMsg);
      return [];
    }
  }, []);

  return {
    meetings,
    users,
    loading,
    error,
    setError,
    fetchMeetings,
    createMeeting,
    updateMeeting,
    deleteMeeting,
    getUpcomingMeetings,
    getMonthlyMeetings,
  };
}
