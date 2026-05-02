import mongoose from 'mongoose';
import { Request, Response } from 'express';
import Task from '../models/Task.model';
import User from '../models/User.model';
import Project from '../models/Project.model';
import Team from '../models/Team.model';
import { extractMentions } from '../utils/editorHelper'; 

interface AuthRequest extends Request {
  user?: {
    id: string;
    role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';
  };
}

// @desc    Create a new task OR subtask (Multi-level)
// @route   POST /api/tasks
// @access  Admin, Manager, or Employee/Intern (Subtasks only)
export const createTask = async (req: AuthRequest, res: Response) => {
  try {
    const { 
      projectId, 
      parentTaskId, 
      title, 
      description,
      priority, 
      status, 
      assigneeIds, 
      dueDate,
      startDate,
      estimatedHours, 
      labels,
      dependencies,
      checklists,
      customFieldValues,
      taskSpecificFields,
      attachments 
    } = req.body;

    let finalProjectId = projectId;
    
    // --- SUBTASK LOGIC ---
    if (parentTaskId) {
      const parentTask = await Task.findById(parentTaskId);
      if (!parentTask) {
        return res.status(404).json({ msg: 'Parent task not found' });
      }

      finalProjectId = parentTask.projectId;

      // Employee/Intern Permission Check
      if (req.user!.role === 'EMPLOYEE' || req.user!.role === 'INTERN') {
        const isAssignedToParent = parentTask.assigneeIds.some(id => id.toString() === req.user!.id);
        
        if (!isAssignedToParent) {
          return res.status(403).json({ msg: 'You can only add subtasks to tasks assigned to you.' });
        }
        
        if (!assigneeIds || !assigneeIds.includes(req.user!.id)) {
          return res.status(403).json({ msg: 'Employees/Interns must assign subtasks to themselves.' });
        }
      }
    } 
    // --- MAIN TASK LOGIC ---
    else {
      if (req.user!.role === 'EMPLOYEE' || req.user!.role === 'INTERN') {
        return res.status(403).json({ msg: 'Employees/Interns cannot create new main tasks.' });
      }
    }

    // --- STANDARD VALIDATION ---
    const project = await Project.findById(finalProjectId).populate('team'); // Populate Team to validate members
    if (!project) {
      return res.status(404).json({ msg: 'Project not found' });
    }

    // Generate Task Key
    const maxTask = await Task.aggregate([
      { $match: { projectId: new mongoose.Types.ObjectId(finalProjectId) } },
      {
        $project: {
          taskKey: 1,
          number: {
            $toInt: { $arrayElemAt: [{ $split: ["$taskKey", "-"] }, -1] }
          }
        }
      },
      { $sort: { number: -1 } },
      { $limit: 1 }
    ]);

    let nextNum = 1;
    if (maxTask.length > 0) {
        nextNum = maxTask[0].number + 1;
    }
    const taskKey = `${project.key}-${nextNum}`;

    // --- ASSIGNMENT PERMISSIONS ---
    const targetAssigneeIds = Array.isArray(assigneeIds) ? assigneeIds : [];

    if (targetAssigneeIds.length === 0) {
        return res.status(400).json({ msg: 'Task must have at least one assignee.' });
    }

    // Prepare list of IDs in the project team (if any)
    const projectTeamMemberIds = (project.team && (project.team as any).members) 
       ? (project.team as any).members.map((m: any) => m.toString()) 
       : [];

    for (const assigneeId of targetAssigneeIds) {
        const isSelfAssign = ((req.user!.role === 'EMPLOYEE' || req.user!.role === 'INTERN') && assigneeId === req.user!.id);

        if (!isSelfAssign) {
            const assigneeUser = await User.findById(assigneeId);
            if (!assigneeUser) return res.status(400).json({ msg: `Assignee not found: ${assigneeId}` });

            if (req.user!.role === 'ADMIN') {
                // Admins can assign to anyone
            } 
            else if (req.user!.role === 'MANAGER') {
                if (assigneeUser.role !== 'EMPLOYEE' && assigneeUser.role !== 'INTERN' && assigneeId !== req.user!.id) {
                    return res.status(400).json({ msg: 'Managers can only assign tasks to Employees, Interns or themselves.' });
                }
                
                // Allow assignment if:
                // 1. Assignee is Direct Report
                const isDirectReport = assigneeUser.managerId?.toString() === req.user!.id;
                
                // 2. Assignee is in a Team managed by this user
                const isTeamMember = await Team.exists({ 
                    managerId: req.user!.id, 
                    members: { $in: [assigneeUser._id] } 
                });

                // 3. Assignee is in the PROJECT'S Team (New Logic Fix)
                const isInProjectTeam = projectTeamMemberIds.includes(assigneeId);

                if (assigneeId === req.user!.id) continue;

                if (!isDirectReport && !isTeamMember && !isInProjectTeam) {
                    return res.status(403).json({ msg: `User ${assigneeUser.name} is not in your team or the project team.` });
                }
            }
        }
    }

    // --- CREATE PAYLOAD ---
    const taskPayload: any = {
      projectId: finalProjectId,
      taskKey,
      title,
      description: description || {}, 
      priority: priority || 'HIGH',
      status,
      assigneeIds: targetAssigneeIds,
      reporterId: req.user!.id,
      dueDate: dueDate ? dueDate : undefined,
      startDate: startDate ? startDate : undefined,
      estimatedHours,
      labels,
      dependencies: dependencies || [],
      checklists: checklists || [],
      customFieldValues: customFieldValues || [],
      taskSpecificFields: taskSpecificFields || [],
      attachments: attachments || [] 
    };

    if (parentTaskId) {
      taskPayload.parentTaskId = parentTaskId;
    }

    const task = new Task(taskPayload);
    await task.save();

    // --- MENTIONS NOTIFICATION ---
    if (description) {
        const mentionedUserIds = extractMentions(description);
        if (mentionedUserIds.length > 0) {
            console.log(`[Notification] Users mentioned in Task ${task.taskKey}:`, mentionedUserIds);
        }
    }
    
    await task.populate('assigneeIds', 'name email');
    await task.populate('reporterId', 'name email');
    await task.populate('projectId', 'name key');
    
    res.status(201).json(task);

  } catch (err) {
    console.error("Error creating task:", err);
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Get tasks
// @route   GET /api/tasks
// @access  Private
export const getTasks = async (req: AuthRequest, res: Response) => {
  try {
    let query: any = {};

    if (req.user?.role === 'EMPLOYEE' || req.user?.role === 'INTERN') {
      query = { assigneeIds: req.user.id };
    }
    else if (req.user?.role === 'MANAGER') {
      query = {
        $or: [
          { assigneeIds: req.user.id }, 
          { reporterId: req.user.id }  
        ]
      };
    }

    if (req.query.projectId) {
      query.projectId = req.query.projectId;
    }

    const tasks = await Task.find(query)
      .populate('assigneeIds', 'name email')
      .populate('reporterId', 'name email')
      .populate('projectId', 'name key')
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Update task status/details
// @route   PUT /api/tasks/:id
// @access  Private
export const updateTask = async (req: AuthRequest, res: Response) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ msg: 'Task not found' });

    // --- PERMISSION CHECKS ---
    if (req.user?.role === 'EMPLOYEE' || req.user?.role === 'INTERN') {
      const isAssignee = task.assigneeIds.some(id => id.toString() === req.user!.id);
      if (!isAssignee) {
        return res.status(403).json({ msg: 'Access denied.' });
      }
    } 
    else if (req.user?.role === 'MANAGER') {
      const isAssignee = task.assigneeIds.some(id => id.toString() === req.user!.id);
      const isCreatedByMe = task.reporterId.toString() === req.user.id;
      if (!isAssignee && !isCreatedByMe) {
        return res.status(403).json({ msg: 'Access denied.' });
      }
    }

    if (req.body.projectId && req.body.projectId !== task.projectId.toString()) {
       return res.status(400).json({ msg: 'Cannot move tasks between projects.' });
    }

    // --- DEPENDENCY BLOCKING LOGIC ---
    if (req.body.status === 'DONE' && task.status !== 'DONE') {
      const waitingDependencies = task.dependencies.filter(d => d.relationType === 'WAITING_ON');
      
      if (waitingDependencies.length > 0) {
        const dependentTaskIds = waitingDependencies.map(d => d.dependentTaskId);
        const incompleteTasks = await Task.countDocuments({
          _id: { $in: dependentTaskIds },
          status: { $ne: 'DONE' }
        });

        if (incompleteTasks > 0) {
           return res.status(400).json({ 
             msg: `Cannot complete task. It is waiting on ${incompleteTasks} incomplete task(s).` 
           });
        }
      }
    }

    const updatedTask = await Task.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    )
    .populate('assigneeIds', 'name email');

    if (req.body.description) {
        const mentionedUserIds = extractMentions(req.body.description);
        if (mentionedUserIds.length > 0) {
            console.log(`[Notification] Users mentioned in updated Task ${task.taskKey}:`, mentionedUserIds);
        }
    }

    res.json(updatedTask);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Admin or Manager (Own created tasks)
export const deleteTask = async (req: AuthRequest, res: Response) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ msg: 'Task not found' });

    let canDelete = false;
    if (req.user?.role === 'ADMIN') {
      canDelete = true;
    } else if (req.user?.role === 'MANAGER') {
      if (task.reporterId.toString() === req.user.id) {
        canDelete = true;
      }
    } else if (req.user?.role === 'EMPLOYEE' || req.user?.role === 'INTERN') {
      if (task.parentTaskId && task.reporterId.toString() === req.user.id) {
         canDelete = true;
      }
    }

    if (!canDelete) {
      return res.status(403).json({ msg: 'Access denied.' });
    }

    await Task.deleteMany({ parentTaskId: task._id });
    await task.deleteOne();

    return res.json({ msg: 'Task and its subtasks removed' });

  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};


// @desc    Get single task by ID (includes subtasks)
// @route   GET /api/tasks/:id
// @access  Private
export const getTaskById = async (req: AuthRequest, res: Response) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assigneeIds', 'name email')
      .populate('reporterId', 'name email')
      .populate('projectId', 'name key customFieldDefinitions'); 

    if (!task) {
      return res.status(404).json({ msg: 'Task not found' });
    }

    const subtasks = await Task.find({ parentTaskId: task._id })
      .populate('assigneeIds', 'name')
      .sort({ createdAt: 1 });

    const taskObj = task.toObject();
    
    // @ts-ignore
    taskObj.subtasks = subtasks; 

    res.json(taskObj);
  } catch (err : any) {
    console.error(err);
    if (err.kind === 'ObjectId') {
        return res.status(404).json({ msg: 'Task not found' });
    }
    res.status(500).json({ msg: 'Server Error' });
  }
};