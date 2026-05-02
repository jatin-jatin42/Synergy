// src/tests/notification.test.ts
import request from 'supertest';
import app from '../app';
import Notification from '../models/Notification.model';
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

jest.mock('../models/Notification.model');

describe('Notification Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  describe('GET /api/notifications', () => {
    it('should return user notifications', async () => {
      const mockNotifications = [
        {
          _id: '1',
          userId: 'mockUserId',
          message: 'You have a new task',
          read: false,
        },
      ];

      (Notification.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({
            skip: jest.fn().mockResolvedValue(mockNotifications),
          }),
        }),
      });

      (Notification.countDocuments as jest.Mock).mockResolvedValue(1);

      const response = await request(app)
        .get('/api/notifications')
        .set('Authorization', 'Bearer test-token')
        .set('X-Test-Id', 'mockUserId');

      expect(response.status).toBe(200);
    });
  });

  describe('PUT /api/notifications/:id/read', () => {
    it('should mark notification as read', async () => {
      const mockNotification = {
        _id: '507f1f77bcf86cd799439011',
        read: false,
        save: jest.fn().mockResolvedValue(true),
      };

      (Notification.findById as jest.Mock).mockResolvedValue(mockNotification);

      const response = await request(app)
        .put('/api/notifications/507f1f77bcf86cd799439011/read')
        .set('Authorization', 'Bearer test-token')
        .set('X-Test-Id', 'mockUserId');

      expect(response.status).toBe(200);
    });
  });

  describe('PUT /api/notifications/mark-all/read', () => {
    it('should mark all notifications as read', async () => {
      (Notification.updateMany as jest.Mock).mockResolvedValue({ modifiedCount: 5 });

      const response = await request(app)
        .put('/api/notifications/mark-all/read')
        .set('Authorization', 'Bearer test-token')
        .set('X-Test-Id', 'mockUserId');

      expect(response.status).toBe(200);
    });
  });

  describe('DELETE /api/notifications/:id', () => {
    it('should delete a notification', async () => {
      (Notification.findByIdAndDelete as jest.Mock).mockResolvedValue({ _id: '123' });

      const response = await request(app)
        .delete('/api/notifications/123')
        .set('Authorization', 'Bearer test-token')
        .set('X-Test-Id', 'mockUserId');

      expect(response.status).toBe(200);
    });
  });
});
