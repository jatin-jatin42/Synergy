import request from 'supertest';
import app from '../app';
import Task from '../models/Task.model';
import User from '../models/User.model';
import Project from '../models/Project.model';
import Team from '../models/Team.model';
import mongoose from 'mongoose';

// Mock the auth middleware
jest.mock('../middleware/auth.middleware', () => ({
  protect: (req: any, res: any, next: any) => {
    const role = req.header('X-Test-Role') || 'EMPLOYEE';
    const id = req.header('X-Test-Id') || 'mockEmployeeId';
    req.user = { id, role: role as any }; // Cast to any to accept INTERN during test if types conflict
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
jest.mock('../models/User.model');
jest.mock('../models/User.model');
jest.mock('../models/Project.model');
jest.mock('../models/Team.model');

// Manual mock for Task to retain data
jest.mock('../models/Task.model', () => {
  class MockTask {
    constructor(data: any) {
      Object.assign(this, data);
    }
    save() {
      return Promise.resolve(this);
    }
    populate() {
        return Promise.resolve(this);
    }
    deleteOne() {
      return Promise.resolve(this);
    }
    static find = jest.fn();
    static findById = jest.fn();
    static findByIdAndUpdate = jest.fn();
    static countDocuments = jest.fn();
    static deleteMany = jest.fn();
    static aggregate = jest.fn().mockResolvedValue([]); // Mock aggregate
  }
  
  return {
    __esModule: true,
    default: MockTask,
  };
});

describe('Task Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (Task as any).find = jest.fn();
    (Task as any).findById = jest.fn();
    (Task as any).findByIdAndUpdate = jest.fn();
    (Task as any).findByIdAndUpdate = jest.fn();
    (Task as any).countDocuments = jest.fn();
    (Task as any).aggregate = jest.fn().mockResolvedValue([]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  const mockProjectId = '507f1f77bcf86cd799439011';
  const mockAssigneeId = '507f1f77bcf86cd799439012';
  const mockManagerId = '507f1f77bcf86cd799439013';
  const mockParentTaskId = '507f1f77bcf86cd799439014';
  const mockInternId = '507f1f77bcf86cd799439015';

  describe('POST /api/tasks', () => {
    const newTask = {
      projectId: mockProjectId,
      title: 'New Task',
      assigneeIds: [mockAssigneeId],
    };

    it('should allow Manager to assign task to their employee', async () => {
      const mockProject = { _id: mockProjectId, key: 'WEB' };
      const mockPopulate = jest.fn().mockResolvedValue(mockProject);
      (Project.findById as jest.Mock).mockReturnValue({ populate: mockPopulate });
      
      (Task.countDocuments as jest.Mock).mockResolvedValue(0);
      (User.findById as jest.Mock).mockResolvedValue({
        _id: mockAssigneeId,
        role: 'EMPLOYEE',
        managerId: mockManagerId, // Reports to this manager
      });
      (Team.exists as jest.Mock).mockResolvedValue(false);

      const res = await request(app)
        .post('/api/tasks')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', mockManagerId)
        .send(newTask);

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('title', 'New Task');
    });

    it('should prevent Manager from assigning to employee who does not report to them', async () => {
      const mockProject = { _id: mockProjectId, key: 'WEB' };
      const mockPopulate = jest.fn().mockResolvedValue(mockProject);
      (Project.findById as jest.Mock).mockReturnValue({ populate: mockPopulate });
      
      (User.findById as jest.Mock).mockResolvedValue({
        _id: mockAssigneeId,
        role: 'EMPLOYEE',
        name: 'Test Employee',
        managerId: 'otherManagerId', // Reports to someone else
      });
      (Team.exists as jest.Mock).mockResolvedValue(false);

      const res = await request(app)
        .post('/api/tasks')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', mockManagerId)
        .send(newTask);

      expect(res.status).toBe(403);
      expect(res.body.msg).toMatch(/is not in your team or the project team/);
    });

    it('should prevent Employee from creating tasks', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .set('X-Test-Role', 'EMPLOYEE')
        .send(newTask);

      expect(res.status).toBe(403);
    });
    it('should create a subtask with correct parentTaskId', async () => {
      const mockProject = { _id: mockProjectId, key: 'WEB' };
      const mockPopulate = jest.fn().mockResolvedValue(mockProject);
      (Project.findById as jest.Mock).mockReturnValue({ populate: mockPopulate });

      (Task.countDocuments as jest.Mock).mockResolvedValue(0);
      (Task.findById as jest.Mock).mockResolvedValue({ 
        _id: mockParentTaskId, 
        projectId: mockProjectId,
        assigneeIds: [mockManagerId],
        parentTaskId: null
      });
      (User.findById as jest.Mock).mockResolvedValue({
        _id: mockAssigneeId,
        role: 'EMPLOYEE',
        managerId: mockManagerId,
      });
      (Team.exists as jest.Mock).mockResolvedValue(true);

      const subTask = {
        projectId: mockProjectId,
        parentTaskId: mockParentTaskId,
        title: 'Sub Task',
        assigneeIds: [mockAssigneeId],
      };

      const res = await request(app)
        .post('/api/tasks')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', mockManagerId)
        .send(subTask);

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('parentTaskId', mockParentTaskId);
    });

    it('should return parentTaskId: null when creating a root task (User Scenario)', async () => {
      const mockProject = { _id: mockProjectId, key: 'WEB' };
      const mockPopulate = jest.fn().mockResolvedValue(mockProject);
      (Project.findById as jest.Mock).mockReturnValue({ populate: mockPopulate });
      
      (Task.countDocuments as jest.Mock).mockResolvedValue(0);
      (Team.exists as jest.Mock).mockResolvedValue(true);
      (User.findById as jest.Mock).mockResolvedValue({
        _id: mockAssigneeId,
        role: 'EMPLOYEE',
        managerId: mockManagerId,
      });

      const rootTask = {
        projectId: mockProjectId,
        title: 'Main Parent Task 2',
        description: 'This is the root task',
        priority: 'HIGH',
        assigneeIds: [mockAssigneeId]
      };

      const res = await request(app)
        .post('/api/tasks')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', mockManagerId)
        .send(rootTask);

      expect(res.status).toBe(201);
      expect(res.body.parentTaskId).toBeFalsy(); // Can be null or undefined
    });
  });

  describe('GET /api/tasks', () => {
    it('should return tasks assigned to the logged-in employee', async () => {
      const mockTasks = [{ title: 'Task 1' }];
      
      const mockSort = jest.fn().mockResolvedValue(mockTasks);
      const mockPopulate3 = jest.fn().mockReturnValue({ sort: mockSort });
      const mockPopulate2 = jest.fn().mockReturnValue({ populate: mockPopulate3 });
      const mockPopulate1 = jest.fn().mockReturnValue({ populate: mockPopulate2 });
      
      (Task.find as jest.Mock).mockReturnValue({ populate: mockPopulate1 });

      const res = await request(app)
        .get('/api/tasks')
        .set('X-Test-Role', 'EMPLOYEE')
        .set('X-Test-Id', 'mockEmployeeId');

      expect(res.status).toBe(200);
      expect(res.body).toEqual(mockTasks);
      expect(Task.find).toHaveBeenCalledWith(expect.objectContaining({ assigneeIds: 'mockEmployeeId' }));
    });
  });

  describe('PUT /api/tasks/:id', () => {
    it('should allow Employee to update status of assigned task', async () => {
      const mockTask = {
        _id: 'mockTaskId',
        assigneeIds: ['mockEmployeeId'],
        status: 'DONE'
      };
      (Task.findById as jest.Mock).mockResolvedValue(mockTask);

      const mockQuery = {
          populate: jest.fn().mockResolvedValue(mockTask)
      };
      (Task.findByIdAndUpdate as jest.Mock).mockReturnValue(mockQuery);

      const res = await request(app)
        .put('/api/tasks/mockTaskId')
        .set('X-Test-Role', 'EMPLOYEE')
        .set('X-Test-Id', 'mockEmployeeId')
        .send({ status: 'DONE' });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('DONE');
    });

    it('should prevent Employee from updating task not assigned to them', async () => {
      const mockTask = {
        _id: 'mockTaskId',
        assigneeIds: ['otherEmployeeId'],
      };
      (Task.findById as jest.Mock).mockResolvedValue(mockTask);

      const res = await request(app)
        .put('/api/tasks/mockTaskId')
        .set('X-Test-Role', 'EMPLOYEE')
        .set('X-Test-Id', 'mockEmployeeId')
        .send({ status: 'DONE' });

      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/tasks/:id', () => {
    it('should allow Manager to delete task they created', async () => {
      const mockTask = {
        _id: 'mockTaskId',
        reporterId: 'mockManagerId',
        deleteOne: jest.fn().mockResolvedValue(true),
      };
      (Task.findById as jest.Mock).mockResolvedValue(mockTask);

      const res = await request(app)
        .delete('/api/tasks/mockTaskId')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', 'mockManagerId');

      expect(res.status).toBe(200);
      expect(mockTask.deleteOne).toHaveBeenCalled();
    });

    it('should prevent Manager from deleting task they did not create', async () => {
      const mockTask = {
        _id: 'mockTaskId',
        reporterId: 'otherManagerId',
      };
      (Task.findById as jest.Mock).mockResolvedValue(mockTask);

      const res = await request(app)
        .delete('/api/tasks/mockTaskId')
        .set('X-Test-Role', 'MANAGER')
        .set('X-Test-Id', 'mockManagerId');

      expect(res.status).toBe(403);
    });
  });

    describe('INTERN Role Tests', () => {
    const newSubTask = {
        projectId: mockProjectId,
        parentTaskId: mockParentTaskId,
        title: 'Intern SubTask',
        assigneeIds: [mockInternId], // Self assign
    };

    it('should allow INTERN to create subtask assigned to themselves', async () => {
        const mockProject = { _id: mockProjectId, key: 'WEB' };
        const mockPopulate = jest.fn().mockResolvedValue(mockProject);
        (Project.findById as jest.Mock).mockReturnValue({ populate: mockPopulate });

        (Task.countDocuments as jest.Mock).mockResolvedValue(0);
        (Task.findById as jest.Mock).mockResolvedValue({ 
          _id: mockParentTaskId, 
          projectId: mockProjectId,
          assigneeIds: [mockInternId], 
          parentTaskId: null
        });
        (User.findById as jest.Mock).mockResolvedValue({
          _id: mockInternId,
          role: 'INTERN',
        });
        (Team.exists as jest.Mock).mockResolvedValue(true);
  
        const res = await request(app)
          .post('/api/tasks')
          .set('X-Test-Role', 'INTERN')
          .set('X-Test-Id', mockInternId)
          .send(newSubTask);
  
        expect(res.status).toBe(201);
    });

    it('should prevent INTERN from creating main task', async () => {
        const newTask = {
            projectId: mockProjectId,
            title: 'Intern Main Task',
            assigneeIds: [mockInternId],
        };
        const res = await request(app)
          .post('/api/tasks')
          .set('X-Test-Role', 'INTERN')
          .set('X-Test-Id', mockInternId)
          .send(newTask);
  
        expect(res.status).toBe(403); 
        expect(res.body.msg).toMatch(/cannot create new main tasks/);
    });

    it('should allow Manager to assign task to INTERN', async () => {
        const mockProject = { _id: mockProjectId, key: 'WEB' };
        const mockPopulate = jest.fn().mockResolvedValue(mockProject);
        (Project.findById as jest.Mock).mockReturnValue({ populate: mockPopulate });

        (Task.countDocuments as jest.Mock).mockResolvedValue(0);
        (User.findById as jest.Mock).mockResolvedValue({
            _id: mockInternId,
            role: 'INTERN',
            managerId: mockManagerId,
        });
        (Team.exists as jest.Mock).mockResolvedValue(false);

        const res = await request(app)
            .post('/api/tasks')
            .set('X-Test-Role', 'MANAGER')
            .set('X-Test-Id', mockManagerId)
            .send({
                projectId: mockProjectId,
                title: 'Task for Intern',
                assigneeIds: [mockInternId],
            });

        expect(res.status).toBe(201);
    });
  });
});
