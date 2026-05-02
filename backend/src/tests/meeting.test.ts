/// <reference types="jest" />
// src/tests/meeting.test.ts
import request from 'supertest';
import app from '../app';
import Meeting from '../models/Meeting.model';
import User from '../models/User.model';
import mongoose from 'mongoose';

// Mock passport
jest.mock('passport-google-oauth20', () => ({
  Strategy: class {
    name = 'google';
    constructor(_options: any, _verify: any) {}
    authenticate() {}
  },
}));

// Mock auth middleware
jest.mock('../middleware/auth.middleware', () => ({
  protect: (req: any, res: any, next: any) => {
    const role = req.header('X-Test-Role') || 'MANAGER';
    const id = req.header('X-Test-Id') || 'mockUserId';
    req.user = { id, role };
    next();
  },
  adminOnly: (req: any, res: any, next: any) => next(),
  managerOnly: (req: any, res: any, next: any) => next(),
  employeeOnly: (req: any, res: any, next: any) => next(),
}));

jest.mock('../middleware/role.middleware', () => ({
  authorize: (...roles: string[]) => (req: any, res: any, next: any) => next(),
}));

jest.mock('../models/Meeting.model');
jest.mock('../models/Meeting.model');
jest.mock('../models/User.model');
jest.mock('../utils/notificationEngine', () => ({
  notifyMeetingInvitation: jest.fn(),
}));

describe('Meeting Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  describe('GET /api/meetings', () => {
    it('should return all meetings', async () => {
      const mockMeetings = [
        {
          _id: '507f1f77bcf86cd799439011',
          title: 'Sprint Planning',
          date: new Date(),
          duration: 60,
          organizerId: 'user1',
        },
      ];

      (Meeting.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockResolvedValue(mockMeetings),
        }),
      });

      const response = await request(app)
        .get('/api/meetings')
        .set('X-Test-Role', 'MANAGER');

      expect(response.status).toBe(200);
    });
  });

  describe('POST /api/meetings', () => {
    it('should create a new meeting', async () => {
      const mockMeeting = {
        _id: 'meeting123',
        title: 'Team Standup',
        date: new Date(),
        duration: 30,
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockResolvedValue(true),
      };

      (Meeting.prototype.save as jest.Mock) = jest.fn().mockImplementation(function(this: any) {
        return Promise.resolve({
          ...this,
          _id: 'meeting123',
          organizer: 'mockUserId',
          populate: jest.fn().mockReturnThis(),
        });
      });
      (Meeting as unknown as jest.Mock).mockImplementation((data) => ({
        ...data,
        _id: 'meeting123',
        organizer: 'mockUserId',
        save: jest.fn().mockResolvedValue({
           ...data,
           _id: 'meeting123',
           organizer: 'mockUserId',
        }),
        populate: jest.fn().mockReturnThis(),
      }));

      (User.find as jest.Mock).mockResolvedValue([{ _id: 'user1' }, { _id: 'user2' }]);

      const response = await request(app)
        .post('/api/meetings')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', 'mockUserId')
        .send({
          title: 'Team Standup',
          startTime: new Date(Date.now() + 86400000).toISOString(),
          endTime: new Date(Date.now() + 90000000).toISOString(),
          duration: 30,
          attendees: ['user1', 'user2'],
        });

      expect(response.status).toBe(201);
    });
  });

  describe('GET /api/meetings/:id', () => {
    it('should return a specific meeting', async () => {
      const mockMeeting = {
        _id: '507f1f77bcf86cd799439011',
        title: 'Sprint Planning',
        date: new Date(),
        organizer: { _id: 'mockUserId', name: 'Test User' },
        attendees: [{ _id: 'mockUserId', name: 'Test User' }],
      };

      (Meeting.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockMeeting),
      });

      const response = await request(app)
        .get('/api/meetings/507f1f77bcf86cd799439011')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', 'mockUserId');

      expect(response.status).toBe(200);
    });
  });

  describe('PATCH /api/meetings/:id', () => {
    it('should update a meeting', async () => {
      const mockMeeting = {
        _id: '507f1f77bcf86cd799439011',
        title: 'Updated Meeting',
        organizer: { toString: () => 'mockUserId' },
        attendees: [],
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockReturnThis(),
      };

      (Meeting.findById as jest.Mock).mockImplementation((id) => {
        if (id === '507f1f77bcf86cd799439011') {
          return Promise.resolve(mockMeeting);
        }
        return Promise.resolve(null);
      });

      const response = await request(app)
        .patch('/api/meetings/507f1f77bcf86cd799439011')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', 'mockUserId')
        .send({
          title: 'Updated Meeting',
        });

      expect(response.status).toBe(200);
    });
  });

  describe('DELETE /api/meetings/:id', () => {
    it('should delete a meeting', async () => {
      const mockMeeting = {
        _id: '507f1f77bcf86cd799439011',
        title: 'Meeting to delete',
        organizer: { toString: () => 'mockUserId' },
        attendees: [],
        deleteOne: jest.fn().mockResolvedValue(true),
      };

      (Meeting.findById as jest.Mock).mockResolvedValue(mockMeeting);

      const response = await request(app)
        .delete('/api/meetings/507f1f77bcf86cd799439011')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', 'mockUserId');

      expect(response.status).toBe(200);
    });
  });
});
