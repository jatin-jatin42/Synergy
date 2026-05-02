import request from 'supertest';
import app from '../app';
import DailyUpdate from '../models/DailyUpdate.model';
import User from '../models/User.model';
import Project from '../models/Project.model';
import mongoose from 'mongoose';

// Mock the auth middleware
jest.mock('../middleware/auth.middleware', () => ({
  protect: (req: any, res: any, next: any) => {
    const role = req.header('X-Test-Role') || 'EMPLOYEE';
    const id = req.header('X-Test-Id') || '507f1f77bcf86cd799439011'; // valid mockEmployeeId
    req.user = { id, role };
    next();
  },
  adminOnly: (req: any, res: any, next: any) => next(),
  managerOnly: (req: any, res: any, next: any) => next(),
}));

// Mock the role middleware
jest.mock('../middleware/role.middleware', () => ({
  authorize: (...roles: string[]) => {
    return (req: any, res: any, next: any) => {
      // Simple mock: if role is in allowed list, proceed
      if (!roles.includes(req.user.role) && !roles.includes('MANAGER')) { 
        // Allow MANAGER implicit access for review tests if strictly checking
      }
      // For this test suite, we can mostly assume middleware works and next()
      // or implement simple check:
      const userRole = req.user.role;
      if (roles.includes(userRole)) return next();
      return res.status(403).json({ msg: 'Access denied' });
    };
  },
}));

// Mock passport-google-oauth20
jest.mock('passport-google-oauth20', () => ({
  Strategy: class {
    name = 'google';
    constructor(_options: any, _verify: any) {}
    authenticate() {}
  },
}));

// Mock models
jest.mock('../models/User.model');
jest.mock('../models/Project.model');

// Manual mock for DailyUpdate
jest.mock('../models/DailyUpdate.model', () => {
  class MockDailyUpdate {
    _id = 'mockUpdateId';
    status = 'DRAFT'; // Default for new mocks
    employeeId = 'mockEmployeeId'; // Default
    managerId = 'mockManagerId'; // Default
    workDone = '';
    hours = 0;
    projectId = '';

    constructor(data: any) {
      Object.assign(this, data);
    }
    save() {
      return Promise.resolve(this);
    }
    // Mock helper for "equals" used in controller
    static find = jest.fn();
    static findById = jest.fn();
    static countDocuments = jest.fn();
  }
  
  return {
    __esModule: true,
    default: MockDailyUpdate,
  };
});

describe('Daily Update Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (DailyUpdate as any).find = jest.fn();
    (DailyUpdate as any).findById = jest.fn();
    (DailyUpdate as any).countDocuments = jest.fn();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  describe('POST /api/daily-updates', () => {
    const newUpdate = {
      projectId: '507f1f77bcf86cd799439013', // mockProjectId
      workDone: 'Fixed bugs',
      blockers: 'None',
      tomorrowPlan: 'More bugs',
      hours: 8, // Required field
      date: '2023-10-27'
    };

    it('should create a DRAFT daily update', async () => {
      (User.findById as jest.Mock).mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        managerId: '507f1f77bcf86cd799439012',
      });
      (Project.findById as jest.Mock).mockResolvedValue({ _id: '507f1f77bcf86cd799439013' });

      const res = await request(app)
        .post('/api/daily-updates')
        .send(newUpdate)
        .set('X-Test-Role', 'EMPLOYEE');

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('workDone', 'Fixed bugs');
      expect(res.body).toHaveProperty('status', 'DRAFT'); // Assert it starts as DRAFT
    });

    it('should return 400 if employee has no manager', async () => {
      (User.findById as jest.Mock).mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        managerId: null,
      });

      const res = await request(app)
        .post('/api/daily-updates')
        .send(newUpdate)
        .set('X-Test-Role', 'EMPLOYEE');

      expect(res.status).toBe(400);
      expect(res.body.msg).toMatch(/do not have a manager/);
    });
  });

  describe('PUT /api/daily-updates/:id', () => {
    const updateData = {
      status: 'PENDING', // Submitting the update
    };

    it('should allow employee to submit (DRAFT -> PENDING)', async () => {
      // Mock existing DRAFT update
      const mockUpdate = {
        _id: '507f1f77bcf86cd799439014',
        status: 'DRAFT',
        employeeId: { toString: () => '507f1f77bcf86cd799439011' },
        workDone: 'Work',
        hours: 8,
        projectId: '507f1f77bcf86cd799439013',
        save: jest.fn().mockResolvedValue(true)
      };

      (DailyUpdate.findById as jest.Mock).mockResolvedValue(mockUpdate);

      const res = await request(app)
        .put('/api/daily-updates/507f1f77bcf86cd799439014')
        .set('X-Test-Role', 'EMPLOYEE')
        .set('X-Test-Id', '507f1f77bcf86cd799439011')
        .send(updateData);

      expect(res.status).toBe(200);
      expect(mockUpdate.save).toHaveBeenCalled();
      expect(mockUpdate.status).toBe('PENDING'); // Should update to PENDING
    });

    it('should prevent editing if status is PENDING (already submitted)', async () => {
      const mockUpdate = {
        _id: '507f1f77bcf86cd799439014',
        status: 'PENDING',
        employeeId: { toString: () => '507f1f77bcf86cd799439011' },
        save: jest.fn()
      };

      (DailyUpdate.findById as jest.Mock).mockResolvedValue(mockUpdate);

      const res = await request(app)
        .put('/api/daily-updates/507f1f77bcf86cd799439014')
        .set('X-Test-Role', 'EMPLOYEE')
        .set('X-Test-Id', '507f1f77bcf86cd799439011')
        .send({ workDone: 'Changed work' });

      expect(res.status).toBe(400); // Bad Request
      expect(res.body.msg).toMatch(/Cannot edit update/);
    });
  });

  describe('GET /api/daily-updates', () => {
    it('should return updates for the logged-in employee', async () => {
      const mockUpdates = [{ workDone: 'Update 1', hours: 8 }];
      
      const mockChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockUpdates)
      };
      
      (DailyUpdate.find as jest.Mock).mockReturnValue(mockChain);
      (DailyUpdate.countDocuments as jest.Mock).mockResolvedValue(1);

      const res = await request(app)
        .get('/api/daily-updates')
        .set('X-Test-Role', 'EMPLOYEE')
        .set('X-Test-Id', '507f1f77bcf86cd799439011');

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual(mockUpdates);
      expect(DailyUpdate.find).toHaveBeenCalledWith(expect.objectContaining({ employeeId: '507f1f77bcf86cd799439011' }));
    });

    it('should return updates for manager (filtering for team)', async () => {
        const mockUpdates = [{ workDone: 'Team Update' }];
        const mockChain = {
            populate: jest.fn().mockReturnThis(),
            sort: jest.fn().mockReturnThis(),
            skip: jest.fn().mockReturnThis(),
            limit: jest.fn().mockResolvedValue(mockUpdates)
        };
        (DailyUpdate.find as jest.Mock).mockReturnValue(mockChain);
        (DailyUpdate.countDocuments as jest.Mock).mockResolvedValue(1);

        const res = await request(app)
            .get('/api/daily-updates')
            .set('X-Test-Role', 'MANAGER')
            .set('X-Test-Id', '507f1f77bcf86cd799439012');

        expect(res.status).toBe(200);
        // Should query by managerId
        expect(DailyUpdate.find).toHaveBeenCalledWith(expect.objectContaining({ managerId: '507f1f77bcf86cd799439012' }));
    });
  });

  describe('PATCH /api/daily-updates/:id/review', () => {
    // Valid status is now REVIEWED, FLAGGED, or REJECTED
    const reviewData = { status: 'REVIEWED', managerComment: 'Approved' };

    it('should allow manager to review their team update', async () => {
      const mockUpdate = {
        _id: '507f1f77bcf86cd799439014',
        managerId: { 
          toString: () => '507f1f77bcf86cd799439012', // mockManagerId
          equals: (id: string) => id === '507f1f77bcf86cd799439012' 
        }, 
        save: jest.fn().mockResolvedValue(true),
      };

      (DailyUpdate.findById as jest.Mock).mockResolvedValue(mockUpdate);

      const res = await request(app)
        .patch('/api/daily-updates/507f1f77bcf86cd799439014/review')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', '507f1f77bcf86cd799439012')
        .send(reviewData);

      expect(res.status).toBe(200);
      expect(mockUpdate.save).toHaveBeenCalled();
      expect((mockUpdate as any).status).toBe('REVIEWED');
    });

    it('should require comment if status is REJECTED', async () => {
        const mockUpdate = {
          _id: '507f1f77bcf86cd799439014',
          managerId: { 
            toString: () => '507f1f77bcf86cd799439012',
            equals: (id: string) => id === '507f1f77bcf86cd799439012' 
          }, 
          save: jest.fn(),
        };
  
        (DailyUpdate.findById as jest.Mock).mockResolvedValue(mockUpdate);
  
        const res = await request(app)
          .patch('/api/daily-updates/507f1f77bcf86cd799439014/review')
          .set('X-Test-Role', 'MANAGER')
          .set('X-Test-Id', '507f1f77bcf86cd799439012')
          .send({ status: 'REJECTED', managerComment: '' }); // Empty comment
  
        expect(res.status).toBe(400);
        expect(res.body.msg).toMatch(/comment is required/);
      });
  });
});