import request from 'supertest';
import app from '../app';
import Project from '../models/Project.model';
import User from '../models/User.model';
import mongoose from 'mongoose';

// Mock the auth middleware
// Mock the auth middleware
jest.mock('../middleware/auth.middleware', () => ({
  protect: (req: any, res: any, next: any) => {
    const role = req.header('X-Test-Role') || 'ADMIN';
    const id = req.header('X-Test-Id') || 'mockUserId';
    req.user = { id, role };
    next();
  },
  adminOnly: (req: any, res: any, next: any) => next(),
  managerOnly: (req: any, res: any, next: any) => next(),
}));

// Mock Team model
jest.mock('../models/Team.model', () => ({
  find: jest.fn(),
}));
import Team from '../models/Team.model';

jest.mock('passport-google-oauth20', () => ({
  Strategy: class {
    name = 'google';
    constructor(_options: any, _verify: any) {}
    authenticate() {}
  },
}));

// Mock the Project model
jest.mock('../models/Project.model');
// Mock the User model
jest.mock('../models/User.model');

describe('Project Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await mongoose.disconnect(); // Close the connection after tests
  });

  describe('GET /api/projects', () => {
    it('should return all projects for admin', async () => {
      const mockProjects = [
        { name: 'Project 1', status: 'active' },
        { name: 'Project 2', status: 'completed' },
      ];

      // Mock chained populate
      const mockPopulate3 = jest.fn().mockReturnValue({
        sort: jest.fn().mockResolvedValue(mockProjects)
      });
      const mockPopulate2 = jest.fn().mockReturnValue({
        populate: mockPopulate3
      });
      const mockPopulate1 = jest.fn().mockReturnValue({
        populate: mockPopulate2
      });
      
      (Project.find as jest.Mock).mockReturnValue({
        populate: mockPopulate1,
      });

      const res = await request(app).get('/api/projects');

      expect(res.status).toBe(200);
      expect(res.body).toEqual(mockProjects);
      expect(Project.find).toHaveBeenCalled();
    });

    it('should return projects managed by direct manager for employee', async () => {
      const mockProjects = [{ name: 'Manager Project' }];
      
      // Mock User to return managerId
      (User.findById as jest.Mock).mockResolvedValue({ 
        _id: 'mockEmployeeId', 
        role: 'EMPLOYEE',
        managerId: 'mockManagerId' 
      });

      // Mock Team to return no teams
      (Team.find as jest.Mock).mockReturnValue({
        select: jest.fn().mockResolvedValue([])
      });

      // Mock Project.find to return projects
      const mockPopulate3 = jest.fn().mockReturnValue({
        sort: jest.fn().mockResolvedValue(mockProjects)
      });
      const mockPopulate2 = jest.fn().mockReturnValue({
        populate: mockPopulate3
      });
      const mockPopulate1 = jest.fn().mockReturnValue({
        populate: mockPopulate2
      });
      (Project.find as jest.Mock).mockReturnValue({
        populate: mockPopulate1,
      });

      const res = await request(app)
        .get('/api/projects')
        .set('X-Test-Role', 'EMPLOYEE')
        .set('X-Test-Id', 'mockEmployeeId');

      expect(res.status).toBe(200);
      expect(res.body).toEqual(mockProjects);
      
      // Verify the query contained the managerId check
      const findCall = (Project.find as jest.Mock).mock.calls[0][0];
      expect(findCall).toHaveProperty('$or');
      expect(findCall.$or).toContainEqual({ assignedManagerId: 'mockManagerId' });
    });
  });

  describe('POST /api/projects', () => {
    it('should create a new project', async () => {
      const newProject = { 
        name: 'New Project', 
        key: 'NEW',
        description: 'Test Description',
        assignedManagerId: 'mockManagerId'
      };
      const savedProject = { ...newProject, _id: 'mockId' };

      // Mock User validation
      (User.findById as jest.Mock).mockResolvedValue({ _id: 'mockManagerId', role: 'MANAGER' });
      
      // Mock Duplicate Key check
      (Project.findOne as jest.Mock).mockResolvedValue(null);

      // Mock Project creation
      // When using new Project(), it returns an object with save()
      // We need to mock the constructor or the save method.
      // Since we mocked the whole module, Project is a mock constructor.
      // However, usually with mongoose mocks, it's easier to mock the prototype.
      
      // Alternative: Mock Project.prototype.save
      // But since we are mocking the class, instances will be mocks.
      
      // Let's try to mock the implementation of the class
      (Project as unknown as jest.Mock).mockImplementation(() => ({
        save: jest.fn().mockResolvedValue(savedProject),
        ...savedProject
      }));

      const res = await request(app).post('/api/projects').send(newProject);

      expect(res.status).toBe(201);
      // The response body might differ slightly depending on how the controller returns it.
      // The controller returns `project` which is the instance.
      // Our mock instance has `...savedProject`.
      expect(res.body).toEqual(expect.objectContaining({ name: 'New Project' }));
    });
  });
});
