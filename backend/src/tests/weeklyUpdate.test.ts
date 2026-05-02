import request from 'supertest';
import app from '../app';
import WeeklyReport from '../models/WeeklyUpdate.model';
import Project from '../models/Project.model';
import mongoose from 'mongoose';

// Mock the auth middleware
jest.mock('../middleware/auth.middleware', () => ({
  protect: (req: any, res: any, next: any) => {
    const role = req.header('X-Test-Role') || 'MANAGER';
    const id = req.header('X-Test-Id') || 'mockManagerId';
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
      if (!roles.includes(req.user.role)) {
        return res.status(403).json({ msg: 'Access denied' });
      }
      next();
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
jest.mock('../models/Project.model');

// Manual mock for WeeklyReport to retain data
jest.mock('../models/WeeklyUpdate.model', () => {
  class MockWeeklyReport {
    constructor(data: any) {
      Object.assign(this, data);
    }
    save() {
      return Promise.resolve(this);
    }
    deleteOne() {
      return Promise.resolve(this);
    }
    static find = jest.fn();
    static findById = jest.fn();
    static findByIdAndUpdate = jest.fn();
  }
  
  return {
    __esModule: true,
    default: MockWeeklyReport,
  };
});

// Mock countDocuments
(WeeklyReport as any).countDocuments = jest.fn();

describe('Weekly Update Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (WeeklyReport as any).find = jest.fn();
    (WeeklyReport as any).findById = jest.fn();
    (WeeklyReport as any).findByIdAndUpdate = jest.fn();
    (WeeklyReport as any).countDocuments = jest.fn();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  describe('POST /api/weekly-reports', () => {
    const newReport = {
      projectId: 'mockProjectId',
      weekStart: '2023-01-01',
      weekEnd: '2023-01-07',
      summary: 'Weekly Summary',
      progressPercentage: 50,
    };

    it('should create a weekly report for a valid manager', async () => {
      (Project.findById as jest.Mock).mockResolvedValue({
        _id: 'mockProjectId',
        assignedManagerId: 'mockManagerId', // Matches default mock manager
      });

      const res = await request(app)
        .post('/api/weekly-reports')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', 'mockManagerId')
        .send(newReport);

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('summary', 'Weekly Summary');
    });

    it('should return 403 if manager does not own the project', async () => {
      (Project.findById as jest.Mock).mockResolvedValue({
        _id: 'mockProjectId',
        assignedManagerId: 'otherManagerId', // Different manager
      });

      const res = await request(app)
        .post('/api/weekly-reports')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', 'mockManagerId')
        .send(newReport);

      expect(res.status).toBe(403);
      expect(res.body.msg).toMatch(/Access denied/);
    });
  });

  describe('GET /api/weekly-reports', () => {
    it('should return reports for the logged-in manager', async () => {
      const mockReports = [{ summary: 'Report 1' }];
      
      const mockLimit = jest.fn().mockResolvedValue(mockReports);
      const mockSkip = jest.fn().mockReturnValue({ limit: mockLimit });
      const mockSort = jest.fn().mockReturnValue({ skip: mockSkip });
      const mockPopulate2 = jest.fn().mockReturnValue({ sort: mockSort });
      const mockPopulate1 = jest.fn().mockReturnValue({ populate: mockPopulate2 });
      
      (WeeklyReport.find as jest.Mock).mockReturnValue({ populate: mockPopulate1 });
      (WeeklyReport.countDocuments as jest.Mock).mockResolvedValue(1);

      const res = await request(app)
        .get('/api/weekly-reports')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', 'mockManagerId');

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual(mockReports);
      expect(WeeklyReport.find).toHaveBeenCalledWith(expect.objectContaining({ managerId: 'mockManagerId' }));
    });
  });

  describe('PUT /api/weekly-reports/:id', () => {
    it('should update a draft report for the owner', async () => {
      const mockReport = {
        _id: 'mockReportId',
        managerId: 'mockManagerId',
        status: 'DRAFT',
      };
      (WeeklyReport.findById as jest.Mock).mockResolvedValue(mockReport);
      (WeeklyReport.findByIdAndUpdate as jest.Mock).mockResolvedValue({ ...mockReport, summary: 'Updated' });

      const res = await request(app)
        .put('/api/weekly-reports/mockReportId')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', 'mockManagerId')
        .send({ summary: 'Updated' });

      expect(res.status).toBe(200);
      expect(res.body.summary).toBe('Updated');
    });

    it('should prevent updating a submitted report', async () => {
      const mockReport = {
        _id: 'mockReportId',
        managerId: 'mockManagerId',
        status: 'SUBMITTED', // Already submitted
      };
      (WeeklyReport.findById as jest.Mock).mockResolvedValue(mockReport);

      const res = await request(app)
        .put('/api/weekly-reports/mockReportId')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', 'mockManagerId')
        .send({ summary: 'Updated' });

      expect(res.status).toBe(400);
      expect(res.body.msg).toMatch(/Cannot edit a submitted report/);
    });
  });

  describe('DELETE /api/weekly-reports/:id', () => {
    it('should delete a draft report for the owner', async () => {
      const mockReport = {
        _id: 'mockReportId',
        managerId: 'mockManagerId',
        status: 'DRAFT',
        deleteOne: jest.fn().mockResolvedValue(true),
      };
      (WeeklyReport.findById as jest.Mock).mockResolvedValue(mockReport);

      const res = await request(app)
        .delete('/api/weekly-reports/mockReportId')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', 'mockManagerId');

      expect(res.status).toBe(200);
      expect(mockReport.deleteOne).toHaveBeenCalled();
    });

    it('should prevent deleting a submitted report', async () => {
      const mockReport = {
        _id: 'mockReportId',
        managerId: 'mockManagerId',
        status: 'SUBMITTED',
      };
      (WeeklyReport.findById as jest.Mock).mockResolvedValue(mockReport);

      const res = await request(app)
        .delete('/api/weekly-reports/mockReportId')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', 'mockManagerId');

      expect(res.status).toBe(400);
      expect(res.body.msg).toMatch(/Cannot delete a submitted report/);
    });
  });
});
