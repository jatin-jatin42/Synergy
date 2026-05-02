import request from 'supertest';
import app from '../app';
import ToolResource from '../models/ToolResource.model';
import mongoose from 'mongoose';

jest.mock('../middleware/auth.middleware', () => ({
  protect: (req: any, res: any, next: any) => {
    req.user = { id: 'mockUserId', role: req.header('X-Test-Role') || 'EMPLOYEE' };
    next();
  },
  adminOnly: (req: any, res: any, next: any) => next(),
  managerOnly: (req: any, res: any, next: any) => next(), // Fix: Add managerOnly
}));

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

jest.mock('passport-google-oauth20', () => ({
  Strategy: class {
    name = 'google';
    constructor(_options: any, _verify: any) {}
    authenticate() {}
  },
}));

jest.mock('../models/ToolResource.model', () => {
  class MockToolResource {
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
  }
  return {
    __esModule: true,
    default: MockToolResource,
  };
});

describe('Tool Resource Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  describe('POST /api/resources/tools-tech', () => {
    const newTool = {
      toolName: 'Docker',
      category: 'DevOps',
      officialUrl: 'https://docker.com',
      pricing: 'Freemium'
    };

    it('should allow Manager to create a tool', async () => {
      // Remove prototype mock since we use manual mock class
      // (ToolResource.prototype.save as jest.Mock).mockResolvedValue(newTool);

      const res = await request(app)
        .post('/api/resources/tools-tech')
        .set('X-Test-Role', 'MANAGER')
        .send(newTool);

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('toolName', 'Docker');
    });

    it('should deny Intern from creating a tool', async () => {
      const res = await request(app)
        .post('/api/resources/tools-tech')
        .set('X-Test-Role', 'INTERN')
        .send(newTool);

      expect(res.status).toBe(403);
    });
  });
});