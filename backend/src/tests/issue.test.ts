// src/tests/issue.test.ts
import request from 'supertest';
import app from '../app';
import Issue from '../models/Issue.model';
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

jest.mock('../models/Issue.model');

describe('Issue Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  describe('GET /api/issues', () => {
    it('should return all issues', async () => {
      const mockIssues = [
        {
          _id: '507f1f77bcf86cd799439011',
          title: 'Bug in login',
          description: 'Users cannot login',
          status: 'OPEN',
          priority: 'HIGH',
        },
      ];

      (Issue.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockResolvedValue(mockIssues),
        }),
      });

      const response = await request(app)
        .get('/api/issues')
        .set('X-Test-Role', 'EMPLOYEE');

      expect(response.status).toBe(200);
    });
  });

  describe('POST /api/issues', () => {
    it('should create a new issue', async () => {
      const mockIssue = {
        _id: 'issue123',
        title: 'New Bug',
        description: 'Description',
        status: 'OPEN',
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockResolvedValue(true),
      };

      (Issue.prototype.save as jest.Mock) = jest.fn().mockResolvedValue(mockIssue);
      (Issue.prototype.populate as jest.Mock) = jest.fn().mockResolvedValue(mockIssue);

      const response = await request(app)
        .post('/api/issues')
        .set('X-Test-Role', 'EMPLOYEE')
        .set('X-Test-Id', 'mockUserId')
        .send({
          title: 'New Bug',
          description: 'Description',
          priority: 'MEDIUM',
          assignedBy: 'mockUserId',
        });

      expect(response.status).toBe(201);
    });
  });

  describe('GET /api/issues/:id', () => {
    it('should return a specific issue', async () => {
      const mockIssue = {
        _id: '507f1f77bcf86cd799439011',
        title: 'Bug in login',
        status: 'OPEN',
        assignedBy: 'mockUserId',
      };

      (Issue.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockIssue),
      });

      const response = await request(app)
        .get('/api/issues/507f1f77bcf86cd799439011')
        .set('X-Test-Role', 'EMPLOYEE')
        .set('X-Test-Id', 'mockUserId');

      expect(response.status).toBe(200);
    });
  });

  describe('PUT /api/issues/:id', () => {
    it('should update an issue', async () => {
      const mockIssue = {
        _id: '507f1f77bcf86cd799439011',
        title: 'Updated Issue',
        status: 'IN_PROGRESS',
        save: jest.fn().mockResolvedValue(true),
      };

      (Issue.findById as jest.Mock).mockResolvedValue(mockIssue);

      const response = await request(app)
        .put('/api/issues/507f1f77bcf86cd799439011')
        .set('X-Test-Role', 'EMPLOYEE')
        .send({
          status: 'IN_PROGRESS',
        });

      expect(response.status).toBe(200);
    });
  });

  describe('DELETE /api/issues/:id', () => {
    it('should delete an issue', async () => {
      (Issue.findByIdAndDelete as jest.Mock).mockResolvedValue({ _id: '507f1f77bcf86cd799439011' });

      const response = await request(app)
        .delete('/api/issues/507f1f77bcf86cd799439011')
        .set('X-Test-Role', 'ADMIN');

      expect(response.status).toBe(200);
    });
  });
});
