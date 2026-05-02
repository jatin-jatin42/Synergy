import { Request, Response } from 'express';
import Project from '../models/Project.model';
import User from '../models/User.model';
import Team from '../models/Team.model';
import Task from '../models/Task.model'; 

interface AuthRequest extends Request {
  user?: {
    id: string;
    role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';
  };
}

// @desc    Create a new project
// @route   POST /api/projects
// @access  Admin only
export const createProject = async (req: AuthRequest, res: Response) => {
  try {
    const { 
      name, 
      key, 
      description, 
      priority, 
      startDate, 
      endDate, 
      assignedManagerId,
      team, // <--- NEW: Accept team ID
      customFieldDefinitions
    } = req.body;

    // 1. Validate Manager
    const manager = await User.findById(assignedManagerId);
    if (!manager || manager.role !== 'MANAGER') {
      return res.status(400).json({ msg: 'Invalid Manager ID. User must have MANAGER role.' });
    }

    // 2. Validate Team (Optional but recommended)
    if (team) {
       const teamExists = await Team.findById(team);
       if (!teamExists) {
         return res.status(400).json({ msg: 'Invalid Team ID.' });
       }
    }

    // 3. Check Duplicate Key
    const existingKey = await Project.findOne({ key });
    if (existingKey) {
      return res.status(400).json({ msg: `Project Key '${key}' already exists.` });
    }

    const project = new Project({
      name,
      key,
      description,
      priority,
      startDate,
      endDate,
      assignedManagerId,
      team, // <--- NEW: Save team
      createdBy: req.user!.id,
      customFieldDefinitions: customFieldDefinitions || [] 
    });

    await project.save();
    res.status(201).json(project);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Get projects (Filtered by Role)
// @route   GET /api/projects
// @access  Private
export const getProjects = async (req: AuthRequest, res: Response) => {
  try {
    let query: any = {};

    // 1. MANAGER: See only projects they manage
    if (req.user?.role === 'MANAGER') {
      query = { assignedManagerId: req.user.id };
    }

    // 2. EMPLOYEE/INTERN: See projects where they are a Team Member OR managed by their direct manager
    if (req.user?.role === 'EMPLOYEE' || req.user?.role === 'INTERN') {
      const user = await User.findById(req.user.id);
      const userTeams = await Team.find({ members: req.user.id }).select('projectId');
      const teamProjectIds = userTeams.map(team => team.projectId);
      
      if (user?.managerId) {
        query = {
          $or: [
            { _id: { $in: teamProjectIds } },
            { assignedManagerId: user.managerId }
          ]
        };
      } else {
        query = { _id: { $in: teamProjectIds } };
      }
    }

    const projects = await Project.find(query)
      .populate('assignedManagerId', 'name email')
      .populate('createdBy', 'name')
      .populate({
         path: 'team',
         populate: { path: 'members', select: 'name email role' } // <--- NEW: Deep populate team members
      })
      .sort({ createdAt: -1 });

    res.json(projects);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Get single project
// @route   GET /api/projects/:id
// @access  Private
export const getProjectById = async (req: AuthRequest, res: Response) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('assignedManagerId', 'name email')
      .populate({
         path: 'team',
         populate: { path: 'members', select: 'name email role' } // <--- NEW: Deep populate team members
      });

    if (!project) {
      return res.status(404).json({ msg: 'Project not found' });
    }

    // Manager Access Check: Owned OR Team Member
    if (req.user?.role === 'MANAGER') {
       const isManager = project.assignedManagerId._id.toString() === req.user.id;
       const isTeamMember = project.team && (project.team as any).members.some((m: any) => m._id.toString() === req.user!.id);
       
       if (!isManager && !isTeamMember) {
          return res.status(403).json({ msg: 'Access denied. You do not manage or belong to this project.' });
       }
    }
    
    res.json(project);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Update a project
// @route   PUT /api/projects/:id
// @access  Admin (All) OR Manager (Own Projects)
export const updateProject = async (req: AuthRequest, res: Response) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ msg: 'Project not found' });
    }

    const isAdmin = req.user?.role === 'ADMIN';
    const isOwnerManager = req.user?.role === 'MANAGER' && project.assignedManagerId.toString() === req.user.id;

    if (!isAdmin && !isOwnerManager) {
      return res.status(403).json({ msg: 'Access denied. You do not manage this project.' });
    }

    if (req.body.assignedManagerId && !isAdmin) {
      return res.status(403).json({ msg: 'Only Admins can reassign project managers.' });
    }

    const updatedProject = await Project.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    )
    .populate('team'); // Populate team on return

    res.json(updatedProject);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Delete a project
// @route   DELETE /api/projects/:id
// @access  Admin only
export const deleteProject = async (req: AuthRequest, res: Response) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ msg: 'Project not found' });
    }

    // 1. CLEANUP: Delete all tasks associated with this project
    await Task.deleteMany({ projectId: project._id });

    // 2. Delete the project
    await project.deleteOne();
    
    res.json({ msg: 'Project and all associated tasks removed' });
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};