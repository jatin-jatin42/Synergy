import { describe, it, expect, vi, beforeEach } from 'vitest';
import { projectService } from '../../services/project.service';
import api from '../../services/api';

// Mock the API module
vi.mock('../../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('projectService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch all projects', async () => {
    const mockProjects = [{ _id: '1', name: 'Project 1' }];
    (api.get as any).mockResolvedValue({ data: mockProjects });

    const result = await projectService.getProjects();

    expect(api.get).toHaveBeenCalledWith('/projects');
    expect(result).toEqual(mockProjects);
  });

  it('should fetch a single project by ID', async () => {
    const mockProject = { _id: '1', name: 'Project 1' };
    (api.get as any).mockResolvedValue({ data: mockProject });

    const result = await projectService.getProjectById('1');

    expect(api.get).toHaveBeenCalledWith('/projects/1');
    expect(result).toEqual(mockProject);
  });

  it('should create a project', async () => {
    const newProject = { name: 'New Project', key: 'NP' };
    const createdProject = { _id: '1', ...newProject };
    (api.post as any).mockResolvedValue({ data: createdProject });

    const result = await projectService.createProject(newProject as any);

    expect(api.post).toHaveBeenCalledWith('/projects', newProject);
    expect(result).toEqual(createdProject);
  });

  it('should update a project', async () => {
    const updateData = { name: 'Updated Project' };
    const updatedProject = { _id: '1', ...updateData };
    (api.put as any).mockResolvedValue({ data: updatedProject });

    const result = await projectService.updateProject('1', updateData as any);

    expect(api.put).toHaveBeenCalledWith('/projects/1', updateData);
    expect(result).toEqual(updatedProject);
  });

  it('should delete a project', async () => {
    const response = { msg: 'Project deleted' };
    (api.delete as any).mockResolvedValue({ data: response });

    const result = await projectService.deleteProject('1');

    expect(api.delete).toHaveBeenCalledWith('/projects/1');
    expect(result).toEqual(response);
  });
});
