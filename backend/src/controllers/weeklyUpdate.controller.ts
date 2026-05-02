import { Request, Response } from 'express';
import WeeklyReport from '../models/WeeklyUpdate.model';
import Project from '../models/Project.model';

interface AuthRequest extends Request {
  user?: {
    id: string;
    role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';
  };
}

// @desc    Create a weekly report (Draft or Submitted)
// @route   POST /api/weekly-reports
// @access  Manager only
export const createWeeklyReport = async (req: AuthRequest, res: Response) => {
  try {
    const { 
      projectId, 
      weekStart, 
      weekEnd, 
      summary, 
      progressPercentage, 
      teamPerformance, 
      issuesFaced, 
      nextWeekPlan,
      status 
    } = req.body;

    // 1. Validate Project Ownership
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ msg: 'Project not found' });
    }

    if (project.assignedManagerId.toString() !== req.user!.id && req.user?.role !== 'ADMIN') {
      return res.status(403).json({ msg: 'Access denied. You are not the manager of this project.' });
    }

    // 2. Create Report
    const report = new WeeklyReport({
      managerId: req.user!.id,
      projectId,
      weekStart,
      weekEnd,
      summary,
      progressPercentage,
      teamPerformance,
      issuesFaced,
      nextWeekPlan,
      status: status || 'DRAFT',
      submittedAt: status === 'SUBMITTED' ? new Date() : undefined
    });

    await report.save();
    res.status(201).json(report);

  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Get weekly reports with Pagination & Filters
// @route   GET /api/weekly-reports
// @access  Private
export const getWeeklyReports = async (req: AuthRequest, res: Response) => {
  try {
    let query: any = {};
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const isEmployee = req.user?.role === 'EMPLOYEE' || req.user?.role === 'INTERN';
    const isManager = req.user?.role === 'MANAGER';
    // Manager: See my own reports
    if (isManager) {
      query = { managerId: req.user!.id };
    }
    // Admin: See all (No filter applied)

    // 2. Filter by Project
    if (req.query.projectId) {
      query.projectId = req.query.projectId;
    }

    // 3. Filter by Status
    if (req.query.status) {
      query.status = req.query.status;
    }

    // 4. Filter by Date Range (based on weekStart)
    if (req.query.startDate || req.query.endDate) {
      query.weekStart = {};
      if (req.query.startDate) {
        query.weekStart.$gte = new Date(req.query.startDate as string);
      }
      if (req.query.endDate) {
        query.weekStart.$lte = new Date(req.query.endDate as string);
      }
    }

    const reports = await WeeklyReport.find(query)
      .populate('projectId', 'name key')
      .populate('managerId', 'name email')
      .sort({ weekStart: -1, createdAt: -1 }) // Newest weeks first
      .skip(skip)
      .limit(limit);

    const total = await WeeklyReport.countDocuments(query);

    // Return structured response matching DailyUpdate format
    res.json({
      data: reports,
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

// @desc    Get single report
// @route   GET /api/weekly-reports/:id
// @access  Private
export const getWeeklyReportById = async (req: AuthRequest, res: Response) => {
  try {
    const report = await WeeklyReport.findById(req.params.id)
      .populate('projectId', 'name key')
      .populate('managerId', 'name email');

    if (!report) {
      return res.status(404).json({ msg: 'Report not found' });
    }

    // Access Control - Managers can only see their own reports, Admins can see all
    if (req.user?.role === 'MANAGER' && report.managerId._id.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Access denied.' });
    }

    res.json(report);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Update a weekly report
// @route   PUT /api/weekly-reports/:id
// @access  Manager (Own Drafts)
export const updateWeeklyReport = async (req: AuthRequest, res: Response) => {
  try {
    const report = await WeeklyReport.findById(req.params.id);

    if (!report) {
      return res.status(404).json({ msg: 'Report not found' });
    }

    // Authorization
    if (report.managerId.toString() !== req.user!.id) {
      return res.status(403).json({ msg: 'Access denied. You do not own this report.' });
    }

    // Can only edit DRAFT or REJECTED reports
    const isDraft = report.status === 'DRAFT';
    const isRejected = report.status === 'REJECTED';
    
    if (!isDraft && !isRejected) {
       return res.status(400).json({ 
         msg: `Cannot edit report in '${report.status}' status. Only DRAFT or REJECTED reports can be edited.` 
       });
    }

    // Track submission timestamp and clear review fields when resubmitting
    if (req.body.status === 'SUBMITTED' && report.status !== 'SUBMITTED') {
      req.body.submittedAt = new Date();
      // Clear previous review data when resubmitting a rejected report
      if (report.status === 'REJECTED') {
        req.body.adminComment = undefined;
        req.body.reviewedBy = undefined;
        req.body.reviewedAt = undefined;
      }
    }

    const updatedReport = await WeeklyReport.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    res.json(updatedReport);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Delete a weekly report
// @route   DELETE /api/weekly-reports/:id
// @access  Manager (Own Drafts) or Admin
export const deleteWeeklyReport = async (req: AuthRequest, res: Response) => {
  try {
    const report = await WeeklyReport.findById(req.params.id);

    if (!report) {
      return res.status(404).json({ msg: 'Report not found' });
    }
    const isEmployee = req.user?.role === 'EMPLOYEE' || req.user?.role === 'INTERN';
    
    if (isEmployee) {
      return res.status(403).json({ msg: 'Access denied. Employees/Interns cannot delete reports.' });
    }

    if (req.user?.role === 'MANAGER') {
      if (report.managerId.toString() !== req.user.id) {
        return res.status(403).json({ msg: 'Access denied.' });
      }
      if (report.status !== 'DRAFT' && report.status !== 'REJECTED') {
        return res.status(400).json({ msg: 'Cannot delete a report that has been submitted. Contact Admin.' });
      }
    }

    await report.deleteOne();
    res.json({ msg: 'Report removed' });
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Review a weekly report (Admin)
// @route   PATCH /api/weekly-reports/:id/review
// @access  Admin only
export const reviewWeeklyReport = async (req: AuthRequest, res: Response) => {
  try {
    const { status, adminComment } = req.body;
    const reportId = req.params.id;

    const report = await WeeklyReport.findById(reportId)
      .populate('projectId', 'name key')
      .populate('managerId', 'name email');

    if (!report) {
      return res.status(404).json({ msg: 'Weekly report not found' });
    }

    // Authorization: Admin only
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({ 
        msg: 'Access denied. Only admins can review weekly reports.' 
      });
    }

    // Validate that report is in SUBMITTED status
    if (report.status !== 'SUBMITTED') {
      return res.status(400).json({ 
        msg: `Cannot review report in '${report.status}' status. Only SUBMITTED reports can be reviewed.` 
      });
    }

    // Validate Input Status
    if (!['APPROVED', 'REJECTED'].includes(status)) {
       return res.status(400).json({ msg: 'Invalid status. Use APPROVED or REJECTED.' });
    }

    // If Rejecting, require comment
    if (status === 'REJECTED' && (!adminComment || adminComment.trim() === '')) {
       return res.status(400).json({ msg: 'A comment is required when rejecting a report.' });
    }

    (report as any).status = status;
    (report as any).adminComment = adminComment;
    
    // Metadata
    (report as any).reviewedBy = req.user!.id;
    (report as any).reviewedAt = new Date();

    await report.save();
    
    const populatedReport = await WeeklyReport.findById(report._id)
      .populate('projectId', 'name key')
      .populate('managerId', 'name email')
      .populate('reviewedBy', 'name email');
    
    res.json(populatedReport);

  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};
