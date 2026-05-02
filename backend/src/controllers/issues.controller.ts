import { Request, Response } from 'express';
import Issue from '../models/Issue.model';
import Team from '../models/Team.model';

interface JwtPayload {
  id: string;
  role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';
}

import { notifyIssueChange } from '../utils/notificationEngine';

// ✅ Create Issue with file uploads (stored in MongoDB)
export const createIssue = async (
  req: Request & { user?: JwtPayload },
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const {
      issueType,
      title,
      description,
      priority,
      assignedToTeam,
    } = req.body;

    if (!title || !assignedToTeam) {
      res.status(400).json({
        success: false,
        message: 'Title and assignedToTeam are required',
      });
      return;
    }

    const team = await Team.findById(assignedToTeam);
    if (!team) {
      res.status(404).json({
        success: false,
        message: 'Assigned team not found',
      });
      return;
    }

    const issue = new Issue({
      issueType: issueType || 'TASK',
      title: title.trim(),
      description: description?.trim() || '',
      priority: priority || 'MEDIUM',
      assignedBy: userId,
      assignedToTeam,
    });

    // ✅ Handle file uploads (multer.memoryStorage + push into DocumentArray)
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      req.files.forEach((file: Express.Multer.File) => {
        issue.attachments.push({
          fileName: file.originalname,
          mimeType: file.mimetype,
          fileSize: file.size,
          data: file.buffer,
          uploadedBy: userId as any,
          uploadedAt: new Date(),
        } as any);
      });
    }

    await issue.save();
    await issue.populate([
      { path: 'assignedBy', select: 'name email' },
      { path: 'assignedToTeam', select: 'name members' },
      { path: 'comments.userId', select: 'name email' },
    ]);

    // ✅ NOTIFY TEAM MEMBERS ABOUT ISSUE CREATION
    await notifyIssueChange(
      issue._id.toString(),
      issue.title,
      [assignedToTeam], // Pass as array
      'created',
      userId,
      undefined // No specific assignee for creation
    );

    res.status(201).json({
      success: true,
      message: 'Issue created successfully',
      data: issue,
    });
  } catch (error: any) {
    console.error('Create issue error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating issue',
      error: error.message,
    });
  }
};

// ✅ Get All Issues (with filters)
export const getIssues = async (
  req: Request & { user?: JwtPayload },
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { status, priority, issueType, assignedTo } = req.query;
    const query: any = {};

    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (issueType) query.issueType = issueType;

    // Get issues assigned to user's team
    if (assignedTo === 'me') {
      const userTeams = await Team.find({ members: userId });
      const teamIds = userTeams.map((t) => t._id);
      query.assignedToTeam = { $in: teamIds };
    }

    const issues = await Issue.find(query)
      .populate([
        { path: 'assignedBy', select: 'name email' },
        { path: 'assignedToTeam', select: 'name members' },
        { path: 'comments.userId', select: 'name email' },
      ])
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: issues.length,
      data: issues,
    });
  } catch (error: any) {
    console.error('Get issues error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching issues',
      error: error.message,
    });
  }
};

// ✅ Get Single Issue by ID
export const getIssueById = async (
  req: Request & { user?: JwtPayload },
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const issue = await Issue.findById(id).populate([
      { path: 'assignedBy', select: 'name email' },
      { path: 'assignedToTeam', select: 'name members' },
      { path: 'comments.userId', select: 'name email' },
    ]);

    if (!issue) {
      res.status(404).json({
        success: false,
        message: 'Issue not found',
      });
      return;
    }

    // Check authorization
    let hasAccess = false;

    if (issue.assignedBy && issue.assignedBy.toString() === userId) {
      hasAccess = true;
    }

    if (issue.assignedToTeam) {
      const teamId = issue.assignedToTeam;
      const team = await Team.findById(teamId);
      if (team?.members.includes(userId as any)) {
        hasAccess = true;
      }
    }

    if (req.user?.role === 'ADMIN' || req.user?.role === 'MANAGER') {
      hasAccess = true;
    }

    if (!hasAccess) {
      res.status(403).json({
        success: false,
        message: 'Access denied',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: issue,
    });
  } catch (error: any) {
    console.error('Get issue error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching issue',
      error: error.message,
    });
  }
};

// ✅ Update Issue
export const updateIssue = async (
  req: Request & { user?: JwtPayload },
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const userRole = req.user?.role;
    const updates = req.body;
    const { status, assignedToTeam } = updates;

    const issue = await Issue.findById(id);

    if (!issue) {
      res.status(404).json({
        success: false,
        message: 'Issue not found',
      });
      return;
    }

    if (issue.assignedBy.toString() !== userId && userRole !== 'ADMIN') {
      res.status(403).json({
        success: false,
        message: 'Only the creator or admin can edit this issue',
      });
      return;
    }

    if (assignedToTeam) {
      const team = await Team.findById(assignedToTeam);
      if (!team) {
        res.status(404).json({
          success: false,
          message: 'Assigned team not found',
        });
        return;
      }
    }

    const allowedUpdates = [
      'issueType',
      'title',
      'description',
      'priority',
      'status',
      'assignedToTeam',
    ];

    allowedUpdates.forEach((key) => {
      if (updates[key] !== undefined) {
        (issue as any)[key] = updates[key];
      }
    });

    issue.updatedAt = new Date();
    await issue.save();
    await issue.populate([
      { path: 'assignedBy', select: 'name email' },
      { path: 'assignedToTeam', select: 'name members' },
      { path: 'comments.userId', select: 'name email' },
    ]);

    // ✅ NOTIFY TEAM MEMBERS ABOUT ISSUE UPDATE
    const action = status === 'CLOSED' || status === 'RESOLVED' ? 'completed' : 'updated';
    await notifyIssueChange(
      issue._id.toString(),
      issue.title,
      [issue.assignedToTeam.toString()], // Pass as array
      action,
      userId || '',
      undefined
    );

    res.status(200).json({
      success: true,
      message: 'Issue updated successfully',
      data: issue,
    });
  } catch (error: any) {
    console.error('Update issue error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating issue',
      error: error.message,
    });
  }
};

// ✅ Delete Issue
export const deleteIssue = async (
  req: Request & { user?: JwtPayload },
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const userRole = req.user?.role;

    const issue = await Issue.findById(id);

    if (!issue) {
      res.status(404).json({
        success: false,
        message: 'Issue not found',
      });
      return;
    }

    if (issue.assignedBy.toString() !== userId && userRole !== 'ADMIN') {
      res.status(403).json({
        success: false,
        message: 'Only the creator or admin can delete this issue',
      });
      return;
    }

    // ✅ NOTIFY TEAM MEMBERS ABOUT ISSUE DELETION
    await notifyIssueChange(
      issue._id.toString(),
      issue.title,
      [issue.assignedToTeam.toString()], // Pass as array
      'deleted',
      userId || '',
      undefined
    );

    await Issue.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Issue deleted successfully',
    });
  } catch (error: any) {
    console.error('Delete issue error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting issue',
      error: error.message,
    });
  }
};

// ✅ Add Comment
export const addComment = async (
  req: Request & { user?: JwtPayload },
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { comment } = req.body;
    const userId = req.user?.id;

    if (!comment || comment.trim() === '') {
      res.status(400).json({
        success: false,
        message: 'Comment cannot be empty',
      });
      return;
    }

    const issue = await Issue.findById(id);

    if (!issue) {
      res.status(404).json({
        success: false,
        message: 'Issue not found',
      });
      return;
    }

    let hasAccess = false;

    if (issue.assignedBy.toString() === userId) {
      hasAccess = true;
    }

    if (issue.assignedToTeam) {
      const teamId = issue.assignedToTeam;
      const team = await Team.findById(teamId);
      if (team?.members.includes(userId as any)) {
        hasAccess = true;
      }
    }

    if (req.user?.role === 'ADMIN' || req.user?.role === 'MANAGER') {
      hasAccess = true;
    }

    if (!hasAccess) {
      res.status(403).json({
        success: false,
        message: 'Access denied',
      });
      return;
    }

    issue.comments.push({
      userId: userId as any,
      comment: comment.trim(),
      createdAt: new Date(),
    });

    await issue.save();
    await issue.populate([
      { path: 'assignedBy', select: 'name email' },
      { path: 'assignedToTeam', select: 'name members' },
      { path: 'comments.userId', select: 'name email' },
    ]);

    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      data: issue,
    });
  } catch (error: any) {
    console.error('Add comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding comment',
      error: error.message,
    });
  }
};

// ✅ Delete Comment
export const deleteComment = async (
  req: Request & { user?: JwtPayload },
  res: Response
): Promise<void> => {
  try {
    const { issueId, commentId } = req.params;
    const userId = req.user?.id;
    const userRole = req.user?.role;

    const issue = await Issue.findById(issueId);

    if (!issue) {
      res.status(404).json({
        success: false,
        message: 'Issue not found',
      });
      return;
    }

    const commentIndex = issue.comments.findIndex(
      (c) => c._id?.toString() === commentId
    );

    if (commentIndex === -1) {
      res.status(404).json({
        success: false,
        message: 'Comment not found',
      });
      return;
    }

    if (
      issue.comments[commentIndex].userId.toString() !== userId &&
      userRole !== 'ADMIN'
    ) {
      res.status(403).json({
        success: false,
        message: 'You can only delete your own comments',
      });
      return;
    }

    issue.comments.splice(commentIndex, 1);
    await issue.save();
    await issue.populate([
      { path: 'assignedBy', select: 'name email' },
      { path: 'assignedToTeam', select: 'name members' },
      { path: 'comments.userId', select: 'name email' },
    ]);

    res.status(200).json({
      success: true,
      message: 'Comment deleted successfully',
      data: issue,
    });
  } catch (error: any) {
    console.error('Delete comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting comment',
      error: error.message,
    });
  }
};

// ✅ Delete Attachment
export const deleteAttachment = async (
  req: Request & { user?: JwtPayload },
  res: Response
): Promise<void> => {
  try {
    const { issueId, attachmentId } = req.params;
    const userId = req.user?.id;
    const userRole = req.user?.role;

    const issue = await Issue.findById(issueId);

    if (!issue) {
      res.status(404).json({
        success: false,
        message: 'Issue not found',
      });
      return;
    }

    const attachmentIndex = issue.attachments.findIndex(
      (a) => a._id?.toString() === attachmentId
    );

    if (attachmentIndex === -1) {
      res.status(404).json({
        success: false,
        message: 'Attachment not found',
      });
      return;
    }

    if (
      issue.attachments[attachmentIndex].uploadedBy?.toString() !== userId &&
      userRole !== 'ADMIN'
    ) {
      res.status(403).json({
        success: false,
        message: 'You can only delete your own attachments',
      });
      return;
    }

    issue.attachments.splice(attachmentIndex, 1);
    await issue.save();
    await issue.populate([
      { path: 'assignedBy', select: 'name email' },
      { path: 'assignedToTeam', select: 'name members' },
      { path: 'comments.userId', select: 'name email' },
    ]);

    res.status(200).json({
      success: true,
      message: 'Attachment deleted successfully',
      data: issue,
    });
  } catch (error: any) {
    console.error('Delete attachment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting attachment',
      error: error.message,
    });
  }
};