import { Request, Response } from 'express';
import mongoose from 'mongoose';
import DailyUpdate from '../models/DailyUpdate.model';
import User from '../models/User.model';
import Project from '../models/Project.model';

// Extend Request to include user info
interface AuthRequest extends Request {
  user?: {
    id: string;
    role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';
  };
}

// @desc    Create a daily update (Draft)
// @route   POST /api/daily-updates
// @access  Employee/Intern
export const createDailyUpdate = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, workDone, blockers, tomorrowPlan, hours, date } = req.body;

    // 1. Get Employee Details (to find Manager)
    const employee = await User.findById(req.user!.id);
    
    if (!employee) {
      return res.status(404).json({ msg: 'User not found' });
    }

    // 2. Validation: Does Employee have a Manager?
    if (!employee.managerId) {
      return res.status(400).json({ 
        msg: 'You do not have a manager assigned. Please contact Admin.' 
      });
    }

    // 3. Validation: Is Project Valid?
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ msg: 'Project not found' });
    }

    // 4. Create Update as DRAFT
    const dailyUpdate = new DailyUpdate({
      employeeId: req.user!.id,
      managerId: employee.managerId,
      projectId,
      workDone,
      blockers,
      tomorrowPlan,
      hours, // New field
      status: 'DRAFT', // Explicitly Draft
      date: date ? new Date(date) : new Date().setHours(0,0,0,0)
    });

    await dailyUpdate.save();
    res.status(201).json(dailyUpdate);

  } catch (err) {
    if ((err as Error).name === 'ValidationError') {
        return res.status(400).json({ msg: (err as Error).message });
    }
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

/**
 * @desc    Get daily updates with Pagination & Filters
 * @route   GET /api/daily-updates
 * @access  Private
 */
export const getDailyUpdates = async (req: AuthRequest, res: Response) => {
  try {
    let query: any = {};
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const userRole = req.user?.role;
    const userId = req.user!.id;

    // 1. Manager Logic
    if (userRole === 'MANAGER') {
      // By default, Manager sees updates assigned to them
      // If 'exclude_own' is true or implicit context suggests reviewing, filter by managerId
      
      const viewingOwn = req.query.view === 'my_updates'; // Optional flag if Manager wants to see their own work
      
      if (viewingOwn) {
         query = { employeeId: userId };
      } else {
         // Viewing Team Updates
         query = { managerId: userId };
         
         // Optional: Filter out manager's own test updates if they report to themselves (rare edge case)
         query.employeeId = { $ne: userId };
      }
    } 
    // 2. Employee/Intern Logic
    else if (userRole === 'EMPLOYEE' || userRole === 'INTERN') {
      query = { employeeId: userId };
    }

    // Common Filters
    if (req.query.projectId) query.projectId = req.query.projectId;
    if (req.query.status) query.status = req.query.status;
    
    // Filter by specific employee (for Managers/Admins)
    if (req.query.employeeId) {
      // Security check: Employees can't spy on others
      if (userRole === 'EMPLOYEE' || userRole === 'INTERN') {
        if (req.query.employeeId !== userId) {
          return res.status(403).json({ msg: 'Access denied' });
        }
      }
      query.employeeId = req.query.employeeId;
    }

    // Date Range
    if (req.query.startDate || req.query.endDate) {
      query.date = {};
      if (req.query.startDate) query.date.$gte = new Date(req.query.startDate as string);
      if (req.query.endDate) query.date.$lte = new Date(req.query.endDate as string);
    }

    const updates = await DailyUpdate.find(query)
      .populate('employeeId', 'name email')
      .populate('projectId', 'name key')
      .populate('reviewedBy', 'name')
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await DailyUpdate.countDocuments(query);

    res.json({
      data: updates,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};


// @desc    Get single daily update by ID
// @route   GET /api/daily-updates/:id
// @access  Private
export const getDailyUpdateById = async (req: AuthRequest, res: Response) => {
  try {
    const dailyUpdate = await DailyUpdate.findById(req.params.id)
      .populate('employeeId', 'name email')
      .populate('managerId', 'name email')
      .populate('projectId', 'name key')
      .populate('reviewedBy', 'name');

    if (!dailyUpdate) {
      return res.status(404).json({ msg: 'Daily update not found' });
    }

    // Authorization Check
    const isOwner = dailyUpdate.employeeId._id.toString() === req.user!.id;
    const isManager = dailyUpdate.managerId._id.toString() === req.user!.id;
    const isAdmin = req.user?.role === 'ADMIN';

    if (!isOwner && !isManager && !isAdmin) {
       return res.status(403).json({ msg: 'Access denied' });
    }

    res.json(dailyUpdate);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Update OR Submit a daily update
// @route   PUT /api/daily-updates/:id
// @access  Private (Employee/Intern/Manager for their own)
export const updateDailyUpdate = async (req: AuthRequest, res: Response) => {
  try {
    const { workDone, blockers, tomorrowPlan, projectId, hours, status } = req.body;
    const updateId = req.params.id;

    const dailyUpdate = await DailyUpdate.findById(updateId);

    if (!dailyUpdate) {
      return res.status(404).json({ msg: 'Daily update not found' });
    }

    // 1. Authorization: Only owner can edit
    if (dailyUpdate.employeeId.toString() !== req.user!.id) {
      return res.status(403).json({ msg: 'Access denied. You can only update your own daily updates.' });
    }

    // 2. Status Validation: Can only edit if Draft or Rejected
    // Exception: If they are only submitting (changing status to PENDING), that's allowed from Draft
    const isDraft = dailyUpdate.status === 'DRAFT';
    const isRejected = dailyUpdate.status === 'REJECTED';
    
    if (!isDraft && !isRejected) {
       return res.status(400).json({ 
         msg: `Cannot edit update in '${dailyUpdate.status}' status. Only DRAFT or REJECTED updates can be edited.` 
       });
    }

    // 3. Update Fields
    if (workDone !== undefined) dailyUpdate.workDone = workDone;
    if (blockers !== undefined) dailyUpdate.blockers = blockers;
    if (tomorrowPlan !== undefined) dailyUpdate.tomorrowPlan = tomorrowPlan;
    if (projectId !== undefined) dailyUpdate.projectId = projectId;
    if (hours !== undefined) dailyUpdate.hours = hours;

    // 4. Handle Submission
    // If user sends status='PENDING', treat it as "Submit" action
    if (status === 'PENDING') {
      // Validate required fields before submission
      if (!dailyUpdate.workDone || !dailyUpdate.hours || !dailyUpdate.projectId) {
         return res.status(400).json({ msg: 'Cannot submit: Work done, Hours, and Project are required.' });
      }
      dailyUpdate.status = 'PENDING';
      dailyUpdate.submittedAt = new Date();
    } 
    // If user wants to reset to Draft (e.g. from Rejected)
    else if (status === 'DRAFT') {
      dailyUpdate.status = 'DRAFT';
    }

    await dailyUpdate.save();
    res.json(dailyUpdate);

  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Review a daily update (Manager)
// @route   PATCH /api/daily-updates/:id/review
// @access  Manager only
export const reviewDailyUpdate = async (req: AuthRequest, res: Response) => {
  try {
    const { status, managerComment } = req.body;
    const updateId = req.params.id;

    const dailyUpdate = await DailyUpdate.findById(updateId);

    if (!dailyUpdate) {
      return res.status(404).json({ msg: 'Daily update not found' });
    }

    // Authorization: Only the assigned manager can review
    if (!dailyUpdate.managerId.equals(req.user!.id)) {
      return res.status(403).json({ 
        msg: `Access denied. You are not the manager for this update.` 
      });
    }

    // Validate Input Status
    if (!['REVIEWED', 'FLAGGED', 'REJECTED'].includes(status)) {
       return res.status(400).json({ msg: 'Invalid status. Use REVIEWED (Approve), REJECTED, or FLAGGED.' });
    }

    // If Rejecting, require comment
    if (status === 'REJECTED' && (!managerComment || managerComment.trim() === '')) {
       return res.status(400).json({ msg: 'A comment is required when rejecting an update.' });
    }

    dailyUpdate.status = status;
    dailyUpdate.managerComment = managerComment;
    
    // Metadata
    dailyUpdate.reviewedBy = new mongoose.Types.ObjectId(req.user!.id);
    dailyUpdate.reviewedAt = new Date();

    await dailyUpdate.save();
    res.json(dailyUpdate);

  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Delete a daily update (Draft only)
// @route   DELETE /api/daily-updates/:id
// @access  Employee/Intern (Own only)
export const deleteDailyUpdate = async (req: AuthRequest, res: Response) => {
  try {
    const updateId = req.params.id;
    const dailyUpdate = await DailyUpdate.findById(updateId);

    if (!dailyUpdate) {
      return res.status(404).json({ msg: 'Daily update not found' });
    }

    // 1. Authorization: Only owner can delete
    if (dailyUpdate.employeeId.toString() !== req.user!.id) {
      return res.status(403).json({ msg: 'Access denied. You can only delete your own updates.' });
    }

    // 2. Status Validation: Can only delete if Draft
    if (dailyUpdate.status !== 'DRAFT') {
      return res.status(400).json({ 
        msg: `Cannot delete update in '${dailyUpdate.status}' status. Only DRAFT updates can be deleted.` 
      });
    }

    await dailyUpdate.deleteOne();
    res.json({ msg: 'Daily update deleted successfully' });

  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};