// // src/types/notifications.types.ts
// export type NotificationType =
//   | 'meeting'
//   | 'meetinginvite'
//   | 'meetingupdate'
//   | 'meetingcanceled'
//   | 'meetingreminder'
//   | 'task'
//   | 'project'
//   | 'system'
//   | 'update'
//   | 'approval';

// export interface NotificationData {
//   meetingId?: string;
//   taskId?: string;
//   projectId?: string;
//   meetingTitle?: string;
//   senderName?: string;
//   [key: string]: any;
// }

// export interface Notification {
//   id: string;
//   userId: string;
//   senderId?: string;
//   type: NotificationType;
//   title: string;
//   message: string;
//   data?: NotificationData;
//   read: boolean;
//   createdAt: string;
//   updatedAt: string;
// }

// export interface NotificationPayload {
//   userId: string;
//   type: NotificationType;
//   title: string;
//   message: string;
//   data?: NotificationData;
// }








// src/types/notifications.types.ts

export type NotificationType = 'project' | 'team' | 'task' | 'subtask' | 'meeting' | 'chat' | 'message' | 'system';

export type NotificationAction = 'created' | 'updated' | 'deleted' | 'assigned' | 'commented' | 'mentioned' | 'completed';

export interface NotificationData {
  projectId?: string;
  teamId?: string;
  taskId?: string;
  meetingId?: string;
  senderName?: string;
  [key: string]: any;
}

export interface Notification {
  _id: string;
  id?: string;
  userId: string;
  senderId?: string;
  type: NotificationType;
  action?: NotificationAction;
  title: string;
  message: string;
  data?: NotificationData;
  read: boolean;
  readAt?: string | Date;
  relatedEntity?: {
    entityType: string;
    entityId: string;
  };
  actionUrl?: string;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface NotificationPayload {
  userId: string;
  type: NotificationType;
  action?: NotificationAction;
  title: string;
  message: string;
  data?: NotificationData;
}

export interface NotificationStats {
  unreadCount: number;
  byType: Record<NotificationType, number>;
}