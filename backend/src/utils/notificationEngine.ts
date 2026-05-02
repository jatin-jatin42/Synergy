// import mongoose from 'mongoose';
// import Notification from '../models/Notification.model';
// import { emitNotification } from './socketEmitter';

// export interface NotificationPayload {
//   userId?: string;
//   userIds?: string[];
//   type: 'team' | 'project' | 'task' | 'subtask' | 'meeting' | 'chat' | 'message' | 'system';
//   action?: 'created' | 'updated' | 'deleted' | 'assigned' | 'commented' | 'mentioned' | 'completed';
//   title: string;
//   message: string;
//   entityType?: string;
//   entityId?: string;
//   icon?: string;
//   color?: string;
//   actionUrl?: string;
// }

// /**
//  * Create and broadcast a notification to one or more users
//  */
// export async function createNotification(payload: NotificationPayload) {
//   try {
//     const userIds = payload.userIds || (payload.userId ? [payload.userId] : []);
    
//     if (userIds.length === 0) {
//       console.warn('No users specified for notification');
//       return [];
//     }

//     // Create notifications for all users
//     const notificationDocs = await Notification.insertMany(
//       userIds.map((userId) => ({
//         userId: new mongoose.Types.ObjectId(userId),
//         type: payload.type,
//         action: payload.action,
//         title: payload.title,
//         message: payload.message,
//         read: false,
//         relatedEntity: {
//           entityType: payload.entityType,
//           entityId: payload.entityId,
//         },
//         icon: payload.icon,
//         color: payload.color,
//         actionUrl: payload.actionUrl,
//       }))
//     );

//     // Emit real-time notification via socket for each user
//     notificationDocs.forEach((notificationDoc) => {
//       emitNotification(notificationDoc.userId.toString(), {
//         ...payload,
//         _id: notificationDoc._id.toString(),
//         id: notificationDoc._id.toString(),
//       });
//     });

//     console.log(`✅ Created ${notificationDocs.length} notifications`);
//     return notificationDocs;
//   } catch (error) {
//     console.error('❌ Error creating notification:', error);
//     throw error;
//   }
// }

// /**
//  * Mark a single notification as read
//  */
// export async function markNotificationAsRead(notificationId: string) {
//   try {
//     const updated = await Notification.findByIdAndUpdate(
//       notificationId,
//       {
//         read: true,
//         readAt: new Date(),
//       },
//       { new: true }
//     );
//     return updated;
//   } catch (error) {
//     console.error('❌ Error marking notification as read:', error);
//     throw error;
//   }
// }

// /**
//  * Mark all notifications as read for a user
//  */
// export async function markAllNotificationsAsRead(userId: string) {
//   try {
//     const result = await Notification.updateMany(
//       { userId, read: false },
//       {
//         read: true,
//         readAt: new Date(),
//       }
//     );
//     console.log(`✅ Marked ${result.modifiedCount} notifications as read`);
//     return result;
//   } catch (error) {
//     console.error('❌ Error marking all notifications as read:', error);
//     throw error;
//   }
// }

// /**
//  * Get notification statistics for a user
//  */
// export async function getNotificationStats(userId: string) {
//   try {
//     const unreadCount = await Notification.countDocuments({ 
//       userId: new mongoose.Types.ObjectId(userId), 
//       read: false 
//     });
    
//     const typeStats = await Notification.aggregate([
//       { 
//         $match: { 
//           userId: new mongoose.Types.ObjectId(userId), 
//           read: false 
//         } 
//       },
//       { $group: { _id: '$type', count: { $sum: 1 } } },
//     ]);

//     return {
//       unreadCount,
//       byType: typeStats.reduce((acc: any, stat) => {
//         acc[stat._id] = stat.count;
//         return acc;
//       }, {}),
//     };
//   } catch (error) {
//     console.error('❌ Error getting notification stats:', error);
//     throw error;
//   }
// }

// /**
//  * Delete old notifications (older than specified days)
//  */
// export async function deleteOldNotifications(daysOld: number = 90) {
//   try {
//     const cutoffDate = new Date();
//     cutoffDate.setDate(cutoffDate.getDate() - daysOld);
    
//     const result = await Notification.deleteMany({
//       createdAt: { $lt: cutoffDate },
//       read: true,
//     });
    
//     console.log(`✅ Deleted ${result.deletedCount} old notifications`);
//     return result;
//   } catch (error) {
//     console.error('❌ Error deleting old notifications:', error);
//     throw error;
//   }
// }

// /**
//  * Create notifications for team members
//  */
// export async function notifyTeam(
//   teamId: string,
//   payload: Omit<NotificationPayload, 'userIds'>,
//   excludeUserId?: string
// ) {
//   try {
//     const Team = require('../models/Team.model').default;
//     const team = await Team.findById(teamId).select('members');
    
//     if (!team) {
//       throw new Error(`Team ${teamId} not found`);
//     }

//     const userIds = team.members
//       .map((member: any) => (member.userId || member)?.toString?.() || member)
//       .filter((id: string) => id && id !== excludeUserId);

//     return createNotification({
//       ...payload,
//       userIds,
//     });
//   } catch (error) {
//     console.error('❌ Error notifying team:', error);
//     throw error;
//   }
// }

// /**
//  * Create notifications for project members
//  */
// export async function notifyProject(
//   projectId: string,
//   payload: Omit<NotificationPayload, 'userIds'>,
//   excludeUserId?: string
// ) {
//   try {
//     const Project = require('../models/TeamProject.model').default;
//     const project = await Project.findById(projectId).select('teamId');
    
//     if (!project) {
//       throw new Error(`Project ${projectId} not found`);
//     }

//     return notifyTeam(project.teamId, payload, excludeUserId);
//   } catch (error) {
//     console.error('❌ Error notifying project:', error);
//     throw error;
//   }
// }

// /**
//  * Create notifications for task assigned users
//  */
// export async function notifyTaskAssignees(
//   taskId: string,
//   payload: Omit<NotificationPayload, 'userIds'>,
//   excludeUserId?: string
// ) {
//   try {
//     const Task = require('../models/Task.model').default;
//     const task = await Task.findById(taskId).select('assignedTo');
    
//     if (!task) {
//       throw new Error(`Task ${taskId} not found`);
//     }

//     const userIds = (task.assignedTo || [])
//       .map((assignee: any) => assignee._id?.toString?.() || assignee)
//       .filter((id: string) => id && id !== excludeUserId);

//     return createNotification({
//       ...payload,
//       userIds,
//     });
//   } catch (error) {
//     console.error('❌ Error notifying task assignees:', error);
//     throw error;
//   }
// }








// utils/notificationEngine.ts

import Notification from '../models/Notification.model';
import Team from '../models/Team.model';
import User from '../models/User.model';
import { Types } from 'mongoose';

/**
 * Helper: Get all users in a team
 */
export async function getTeamMembers(teamId: string) {
  const team = await Team.findById(teamId).select('members managerId');
  if (!team) return [];
  
  const allMembers = [team.managerId, ...team.members];
  return allMembers.filter((id) => id !== null && id !== undefined);
}

/**
 * Notify team members about project changes
 * Excludes creator from notifications
 */
export async function notifyProjectChange(
  projectId: string,
  projectName: string,
  teamIds: string[],
  action: 'created' | 'updated' | 'deleted',
  creatorId: string
) {
  try {
    const allTeamMembers = new Set<string>();
    
    for (const teamId of teamIds) {
      const members = await getTeamMembers(teamId);
      members.forEach((m) => allTeamMembers.add(m.toString()));
    }

    // Remove creator from notification recipients
    allTeamMembers.delete(creatorId);

    const notifications = Array.from(allTeamMembers).map((userId) => ({
      userId: new Types.ObjectId(userId),
      type: 'project',
      action,
      title: `Project ${action === 'deleted' ? 'Deleted' : action === 'updated' ? 'Updated' : 'Created'}`,
      message: `Project "${projectName}" has been ${action === 'deleted' ? 'deleted' : action === 'updated' ? 'updated' : 'created'}.`,
      read: false,
      relatedEntity: {
        entityType: 'Project',
        entityId: projectId,
      },
      icon: action === 'created' ? 'add' : action === 'updated' ? 'edit' : 'delete',
      color: action === 'deleted' ? 'red' : action === 'created' ? 'green' : 'blue',
      actionUrl: action === 'deleted' ? null : `/projects/${projectId}`,
    }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
      console.log(`✅ Project ${action} notifications sent to ${notifications.length} users`);
    }
  } catch (error) {
    console.error(`❌ Error notifying project ${action}:`, error);
  }
}

/**
 * Notify private message receiver
 */
export async function notifyPrivateMessage(
  senderId: string,
  senderName: string,
  recipientId: string,
  messagePreview: string
) {
  try {
    await Notification.create({
      userId: new Types.ObjectId(recipientId),
      type: 'message',
      action: 'mentioned',
      title: 'New Private Message',
      message: `${senderName} sent you a message: "${messagePreview}"`,
      read: false,
      relatedEntity: {
        entityType: 'Message',
        entityId: senderId,
      },
      icon: 'mail',
      color: 'blue',
      actionUrl: `/messages/${senderId}`,
    });
    console.log('✅ Private message notification sent');
  } catch (error) {
    console.error('❌ Error notifying private message:', error);
  }
}

/**
 * Notify team members about team message
 * Excludes sender from notifications
 */
export async function notifyTeamMessage(
  teamId: string,
  senderId: string,
  senderName: string,
  messagePreview: string
) {
  try {
    const teamMembers = await getTeamMembers(teamId);
    
    const notifications = teamMembers
      .filter((id) => id.toString() !== senderId) // Exclude sender
      .map((userId) => ({
        userId: new Types.ObjectId(userId.toString()),
        type: 'message',
        action: 'mentioned',
        title: 'New Team Message',
        message: `${senderName} posted in team: "${messagePreview}"`,
        read: false,
        relatedEntity: {
          entityType: 'Message',
          entityId: teamId,
        },
        icon: 'chat',
        color: 'blue',
        actionUrl: `/team/${teamId}/messages`,
      }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
      console.log(`✅ Team message notifications sent to ${notifications.length} users`);
    }
  } catch (error) {
    console.error('❌ Error notifying team message:', error);
  }
}

/**
 * Notify invited users about meeting
 */
export async function notifyMeetingInvitation(
  meetingId: string,
  meetingTitle: string,
  invitedUserIds: string[],
  organizerId: string
) {
  try {
    const notifications = invitedUserIds.map((userId) => ({
      userId: new Types.ObjectId(userId),
      type: 'meeting',
      action: 'created',
      title: 'Meeting Invitation',
      message: `You are invited to meeting: "${meetingTitle}"`,
      read: false,
      relatedEntity: {
        entityType: 'Meeting',
        entityId: meetingId,
      },
      icon: 'event',
      color: 'purple',
      actionUrl: `/meetings/${meetingId}`,
    }));

    await Notification.insertMany(notifications);
    console.log(`✅ Meeting invitation notifications sent to ${notifications.length} users`);
  } catch (error) {
    console.error('❌ Error notifying meeting invitation:', error);
  }
}

/**
 * Notify team members about issue (subtask) changes
 * Excludes creator from notifications
 */
export async function notifyIssueChange(
  issueId: string,
  issueName: string,
  teamIds: string[],
  action: 'created' | 'updated' | 'deleted' | 'assigned' | 'completed',
  creatorId: string,
  assigneeId?: string
) {
  try {
    const allTeamMembers = new Set<string>();
    
    for (const teamId of teamIds) {
      const members = await getTeamMembers(teamId);
      members.forEach((m) => allTeamMembers.add(m.toString()));
    }

    // Always notify assignee if different from creator
    if (assigneeId && assigneeId !== creatorId) {
      allTeamMembers.add(assigneeId);
    }

    // Remove creator from notification recipients
    allTeamMembers.delete(creatorId);

    const actionMessages: Record<string, string> = {
      created: 'created',
      updated: 'updated',
      deleted: 'deleted',
      assigned: 'assigned to you',
      completed: 'marked as completed',
    };

    const notifications = Array.from(allTeamMembers).map((userId) => ({
      userId: new Types.ObjectId(userId),
      type: 'task',
      action,
      title: `Issue ${action === 'completed' ? 'Completed' : action.charAt(0).toUpperCase() + action.slice(1)}`,
      message: `Issue "${issueName}" has been ${actionMessages[action]}.`,
      read: false,
      relatedEntity: {
        entityType: 'Issue',
        entityId: issueId,
      },
      icon: action === 'completed' ? 'check_circle' : action === 'assigned' ? 'assignment' : 'edit',
      color: action === 'deleted' ? 'red' : action === 'completed' ? 'green' : 'blue',
      actionUrl: `/issues/${issueId}`,
    }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
      console.log(`✅ Issue ${action} notifications sent to ${notifications.length} users`);
    }
  } catch (error) {
    console.error(`❌ Error notifying issue ${action}:`, error);
  }
}

/**
 * Get notification statistics for user
 */
export async function getNotificationStats(userId: string) {
  try {
    const total = await Notification.countDocuments({ userId });
    const unread = await Notification.countDocuments({ userId, read: false });
    const byType = await Notification.aggregate([
      { $match: { userId: new Types.ObjectId(userId) } },
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]);

    return {
      total,
      unread,
      read: total - unread,
      byType: Object.fromEntries(byType.map((t) => [t._id, t.count])),
    };
  } catch (error) {
    console.error('❌ Error getting notification stats:', error);
    return { total: 0, unread: 0, read: 0, byType: {} };
  }
}

/**
 * Mark single notification as read
 */
export async function markNotificationAsRead(notificationId: string) {
  try {
    const updated = await Notification.findByIdAndUpdate(
      notificationId,
      { read: true, readAt: new Date() },
      { new: true }
    );
    return updated;
  } catch (error) {
    console.error('❌ Error marking notification as read:', error);
    throw error;
  }
}

/**
 * Delete old notifications (admin cleanup)
 */
// export async function deleteOldNotifications(daysOld: number = 90) {
//   try {
//     const cutoffDate = new Date();
//     cutoffDate.setDate(cutoffDate.getDate() - daysOld);

//     const result = await Notification.deleteMany({
//       createdAt: { $lt: cutoffDate },
//     });

//     return result;
//   } catch (error) {
//     console.error('❌ Error deleting old notifications:', error);
//     throw error;
//   }
// }
