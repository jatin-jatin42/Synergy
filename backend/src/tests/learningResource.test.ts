import request from 'supertest';
import app from '../app';
import LearningResource from '../models/LearningResource.model';
import mongoose from 'mongoose';

// Mock Auth Middleware
jest.mock('../middleware/auth.middleware', () => ({
  protect: (req: any, res: any, next: any) => {
    req.user = { id: 'mockUserId', role: req.header('X-Test-Role') || 'EMPLOYEE' };
    next();
  },
  adminOnly: (req: any, res: any, next: any) => next(),
  managerOnly: (req: any, res: any, next: any) => next(),
}));

// Mock Role Middleware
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

// Manual Mock for LearningResource
jest.mock('../models/LearningResource.model', () => {
  class MockLearningResource {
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
    default: MockLearningResource,
  };
});

describe('Learning Resource Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  describe('GET /api/resources/learning', () => {
    it('should return all resources for an employee', async () => {
      const mockResources = [{ title: 'React Guide', category: 'Tutorial' }];
      
      const mockSort = jest.fn().mockResolvedValue(mockResources);
      const mockPopulate = jest.fn().mockReturnValue({ sort: mockSort });
      (LearningResource.find as jest.Mock).mockReturnValue({ populate: mockPopulate });

      const res = await request(app)
        .get('/api/resources/learning')
        .set('X-Test-Role', 'EMPLOYEE');

      expect(res.status).toBe(200);
      expect(res.body).toEqual(mockResources);
    });
  });

  describe('POST /api/resources/learning', () => {
    const newResource = {
      title: 'Advanced Node.js',
      category: 'Course',
      url: 'http://test.com',
      difficulty: 'Advanced'
    };

    it('should allow Admin to create a resource', async () => {
      // (LearningResource.prototype.save as jest.Mock).mockResolvedValue(newResource);

      const res = await request(app)
        .post('/api/resources/learning')
        .set('X-Test-Role', 'ADMIN')
        .send(newResource);

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('title', 'Advanced Node.js');
    });

    it('should deny Employee from creating a resource', async () => {
      const res = await request(app)
        .post('/api/resources/learning')
        .set('X-Test-Role', 'EMPLOYEE')
        .send(newResource);

      expect(res.status).toBe(403);
    });
  });
});