// src/tests/message.test.ts
import request from 'supertest';
import app from '../app';
import Message from '../models/Message.model';
import Team from '../models/Team.model';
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
    const role = req.header('X-Test-Role') || 'EMPLOYEE';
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

jest.mock('../models/Message.model');
jest.mock('../models/Team.model');

describe('Message Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  describe('GET /api/messages/:userId', () => {
    it('should return conversation between two users', async () => {
      const mockMessages = [
        {
          _id: '1',
          senderId: 'user1',
          recipientId: '507f1f77bcf86cd799439011',
          content: 'Hello',
        },
      ];

      (Message.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockResolvedValue(mockMessages),
        }),
      });

      const response = await request(app)
        .get('/api/messages/507f1f77bcf86cd799439011')
        .set('Authorization', 'Bearer test-token')
        .set('X-Test-Role', 'EMPLOYEE')
        .set('X-Test-Id', 'user1');

      expect(response.status).toBe(200);
    });
  });

  describe('POST /api/messages/send/:recipientId', () => {
    it('should send a new message', async () => {
      const mockMessage = {
        _id: 'msg123',
        senderId: 'user1',
        recipientId: '507f1f77bcf86cd799439011',
        content: 'Hello',
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockResolvedValue(true),
      };

      (Message.prototype.save as jest.Mock) = jest.fn().mockResolvedValue(mockMessage);
      (Message.prototype.populate as jest.Mock) = jest.fn().mockResolvedValue(mockMessage);

      const response = await request(app)
        .post('/api/messages/send/507f1f77bcf86cd799439011')
        .set('Authorization', 'Bearer test-token')
        .set('X-Test-Role', 'EMPLOYEE')
        .set('X-Test-Id', 'user1')
        .send({
          content: 'Hello',
        });

      expect(response.status).toBe(201);
    });
  });

  describe('GET /api/messages/team/:teamId', () => {
    it('should return team messages', async () => {
      const mockTeam = {
        _id: '507f1f77bcf86cd799439011',
        name: 'Test Team',
        members: ['user1'],
      };

      const mockMessages = [
        {
          _id: '1',
          teamId: '507f1f77bcf86cd799439011',
          senderId: 'user1',
          content: 'Team announcement',
        },
      ];

      (Team.findById as jest.Mock).mockResolvedValue(mockTeam);
      (Message.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockResolvedValue(mockMessages),
        }),
      });

      const response = await request(app)
        .get('/api/messages/team/507f1f77bcf86cd799439011')
        .set('Authorization', 'Bearer test-token')
        .set('X-Test-Role', 'EMPLOYEE')
        .set('X-Test-Id', 'user1');

      expect(response.status).toBe(200);
    });
  });
});
