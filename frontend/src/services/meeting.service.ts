// src/services/meeting.service.ts
import axios from 'axios';
import type { Meeting, MeetingFormData } from '../types/meeting.types';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api';

const getHeaders = () => {
  const token = localStorage.getItem('synergy_token');
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
};

export const meetingService = {
  // ✅ Get all meetings
  getAll: async (): Promise<Meeting[]> => {
    try {
      const { data } = await axios.get(`${API_BASE}/meetings`, { 
        headers: getHeaders() 
      });
      console.log('Get all meetings response:', data);
      return data.meetings || [];
    } catch (error: any) {
      console.error('Get meetings error:', error.response?.data || error.message);
      throw error;
    }
  },

  // ✅ Get single meeting by ID
  getById: async (id: string): Promise<Meeting> => {
    try {
      const { data } = await axios.get(`${API_BASE}/meetings/${id}`, { 
        headers: getHeaders() 
      });
      console.log('Get meeting by ID response:', data);
      return data.meeting;
    } catch (error: any) {
      console.error('Get meeting error:', error.response?.data || error.message);
      throw error;
    }
  },

  // ✅ Create a new meeting
  create: async (meetingData: MeetingFormData): Promise<Meeting> => {
    try {
      const payload = {
        title: meetingData.title,
        description: meetingData.description || '',
        startTime: meetingData.startTime,
        endTime: meetingData.endTime,
        meetingLink: meetingData.meetingLink || '',
        attendees: meetingData.attendees || [],
        reminder: meetingData.reminder || 15,
        // ✅ organizer is set by backend from req.user?.id
      };

      console.log('Creating meeting with payload:', payload);
      
      const { data } = await axios.post(`${API_BASE}/meetings`, payload, { 
        headers: getHeaders() 
      });

      console.log('Create meeting response:', data);
      return data.meeting;
    } catch (error: any) {
      console.error('Create meeting error:', error.response?.data || error.message);
      throw error;
    }
  },

  // ✅ Update a meeting
  update: async (id: string, meetingData: Partial<MeetingFormData>): Promise<Meeting> => {
    try {
      const payload: any = {};

      if (meetingData.title) payload.title = meetingData.title;
      if (meetingData.description !== undefined) payload.description = meetingData.description;
      if (meetingData.startTime) payload.startTime = meetingData.startTime;
      if (meetingData.endTime) payload.endTime = meetingData.endTime;
      if (meetingData.meetingLink !== undefined) payload.meetingLink = meetingData.meetingLink;
      if (meetingData.attendees) payload.attendees = meetingData.attendees;
      if (meetingData.reminder !== undefined) payload.reminder = meetingData.reminder;

      console.log('Updating meeting with payload:', payload);

      const { data } = await axios.patch(`${API_BASE}/meetings/${id}`, payload, { 
        headers: getHeaders() 
      });

      console.log('Update meeting response:', data);
      return data.meeting;
    } catch (error: any) {
      console.error('Update meeting error:', error.response?.data || error.message);
      throw error;
    }
  },

  // ✅ Delete a meeting
  delete: async (id: string): Promise<void> => {
    try {
      const { data } = await axios.delete(`${API_BASE}/meetings/${id}`, { 
        headers: getHeaders() 
      });

      console.log('Delete meeting response:', data);
    } catch (error: any) {
      console.error('Delete meeting error:', error.response?.data || error.message);
      throw error;
    }
  },

  // ✅ Get upcoming meetings
  getUpcoming: async (limit: number = 10): Promise<Meeting[]> => {
    try {
      const { data } = await axios.get(
        `${API_BASE}/meetings/upcoming?limit=${limit}`, 
        { headers: getHeaders() }
      );

      console.log('Get upcoming meetings response:', data);
      return data.meetings || [];
    } catch (error: any) {
      console.error('Get upcoming meetings error:', error.response?.data || error.message);
      throw error;
    }
  },

  // ✅ Get monthly meetings for calendar
  getMonthly: async (year: number, month: number): Promise<Meeting[]> => {
    try {
      const { data } = await axios.get(
        `${API_BASE}/meetings/calendar/monthly?year=${year}&month=${month}`, 
        { headers: getHeaders() }
      );

      console.log('Get monthly meetings response:', data);
      return data.meetings || [];
    } catch (error: any) {
      console.error('Get monthly meetings error:', error.response?.data || error.message);
      throw error;
    }
  },
};
