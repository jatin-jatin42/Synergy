// src/tests/user.test.ts
import request from 'supertest';
import app from '../app';
import User from '../models/User.model';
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
    const role = req.header('X-Test-Role') || 'ADMIN';
    const id = req.header('X-Test-Id') || 'mockUserId';
    req.user = { id, role };
    next();
  },
  adminOnly: (req: any, res: any, next: any) => next(),
  managerOnly: (req: any, res: any, next: any) => next(),
  employeeOnly: (req: any, res: any, next: any) => next(),
}));

// Mock role middleware
jest.mock('../middleware/role.middleware', () => ({
  authorize: (...roles: string[]) => (req: any, res: any, next: any) => next(),
}));

jest.mock('../models/User.model');
jest.mock('../models/Team.model');

describe('User Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  describe('GET /api/users', () => {
    it('should return all users for admin', async () => {
      const mockUsers = [
        { _id: '1', name: 'User 1', email: 'user1@example.com', role: 'EMPLOYEE' },
        { _id: '2', name: 'User 2', email: 'user2@example.com', role: 'MANAGER' },
      ];

      (User.find as jest.Mock).mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUsers),
      });

      const response = await request(app)
        .get('/api/users')
        .set('X-Test-Role', 'ADMIN');

      expect(response.status).toBe(200);
    });
  });

  describe('GET /api/users/:id', () => {
    it('should return a specific user', async () => {
      const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        name: 'John Doe',
        email: 'john@example.com',
        role: 'EMPLOYEE',
      };

      (User.findById as jest.Mock).mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser),
      });

      const response = await request(app)
        .get('/api/users/507f1f77bcf86cd799439011')
        .set('X-Test-Role', 'ADMIN');

      expect(response.status).toBe(200);
    });

    it('should return 404 if user not found', async () => {
      (User.findById as jest.Mock).mockReturnValue({
        select: jest.fn().mockResolvedValue(null),
      });

      const response = await request(app)
        .get('/api/users/999')
        .set('X-Test-Role', 'ADMIN');

      expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/users/:id', () => {
    it('should update user successfully', async () => {
      const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        name: 'John Updated',
        email: 'john@example.com',
        role: 'MANAGER',
        save: jest.fn().mockResolvedValue(true),
      };

      (User.findById as jest.Mock).mockResolvedValue(mockUser);

      const response = await request(app)
        .put('/api/users/507f1f77bcf86cd799439011')
        .set('X-Test-Role', 'ADMIN')
        .send({
          name: 'John Updated',
          role: 'MANAGER',
        });

      expect(response.status).toBe(200);
    });
  });

  describe('DELETE /api/users/:id', () => {
    it('should delete user successfully', async () => {
      (User.findByIdAndDelete as jest.Mock).mockResolvedValue({ _id: '507f1f77bcf86cd799439011' });

      const response = await request(app)
        .delete('/api/users/507f1f77bcf86cd799439011')
        .set('X-Test-Role', 'ADMIN');

      expect(response.status).toBe(200);
    });
  });

  describe('GET /api/users/teams', () => {
    it('should return all teams', async () => {
      const mockTeams = [
        { _id: '1', name: 'Team Alpha', managerId: 'mgr1' },
        { _id: '2', name: 'Team Beta', managerId: 'mgr2' },
      ];

      (Team.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockTeams),
      });

      const response = await request(app)
        .get('/api/users/teams')
        .set('X-Test-Role', 'ADMIN');

      expect(response.status).toBe(200);
    });
  });

  describe('POST /api/users/teams', () => {
    it('should create a new team', async () => {
      const mockTeam = {
        _id: 'team123',
        name: 'New Team',
        managerId: 'mgr123',
        members: [],
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockResolvedValue(true),
      };

      (Team.prototype.save as jest.Mock) = jest.fn().mockResolvedValue(mockTeam);
      (Team.prototype.populate as jest.Mock) = jest.fn().mockResolvedValue(mockTeam);

      const response = await request(app)
        .post('/api/users/teams')
        .set('X-Test-Role', 'ADMIN')
        .send({
          name: 'New Team',
          managerId: 'mgr123',
        });

      expect(response.status).toBe(201);
    });
  });
});
