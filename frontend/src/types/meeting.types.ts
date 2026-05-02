// src/types/meeting.types.ts
export interface Meeting {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  meetingLink?: string;
  organizer: string;
  attendees: string[];
  status: 'scheduled' | 'ongoing' | 'completed' | 'cancelled';
  reminder?: number;
  duration?: number; // virtual field
  createdAt?: string;
  updatedAt?: string;
}

export interface MeetingFormData {
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  meetingLink?: string;
  attendees: string[];
  reminder?: number;
}

export interface User {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  role: string;
}
