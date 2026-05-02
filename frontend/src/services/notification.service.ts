// // src/services/notifications.service.ts
// import api from './api';

// export const notificationService = {
//   // Get all notifications
//   getNotifications: async (limit: number = 50, skip: number = 0) => {
//     const res = await api.get('/notifications', {
//       params: { limit, skip },
//     });
//     // Backend returns: { data: { notifications, total, unread, limit, skip }, success: true }
//     return res.data;
//   },

//   // Mark a single notification as read
//   markAsRead: (notificationId: string) => {
//     return api.put(`/notifications/${notificationId}/read`);
//   },

//   // Mark all notifications as read
//   markAllAsRead: () => {
//     return api.put('/notifications/mark-all-read');
//   },

//   // Delete a single notification
//   deleteNotification: (notificationId: string) => {
//     return api.delete(`/notifications/${notificationId}`);
//   },

//   // Clear all notifications
//   clearAllNotifications: () => {
//     return api.delete('/notifications');
//   },
// };







// src/services/notifications.service.ts
import api from './api';
import type { Notification, NotificationStats } from '../types/notification.types';

export const notificationService = {
  // Get all notifications with pagination
  getNotifications: async (limit: number = 50, skip: number = 0) => {
    try {
      const response = await api.get('/notifications', { params: { limit, skip } });
      return response.data;
    } catch (error) {
      console.error('❌ Error fetching notifications:', error);
      throw error;
    }
  },

  // Get notification stats
  getStats: async () => {
    try {
      const response = await api.get('/notifications/stats');
      return response.data;
    } catch (error) {
      console.error('❌ Error fetching stats:', error);
      throw error;
    }
  },

  // Mark single notification as read
  markAsRead: async (notificationId: string): Promise<Notification> => {
    try {
      const response = await api.put(`/notifications/${notificationId}/read`);
      return response.data;
    } catch (error) {
      console.error('❌ Error marking notification as read:', error);
      throw error;
    }
  },

  // Mark all notifications as read
  markAllAsRead: async () => {
    try {
      const response = await api.put('/notifications/mark-all/read');
      return response.data;
    } catch (error) {
      console.error('❌ Error marking all as read:', error);
      throw error;
    }
  },

  // Delete single notification
  deleteNotification: async (notificationId: string) => {
    try {
      const response = await api.delete(`/notifications/${notificationId}`);
      return response.data;
    } catch (error) {
      console.error('❌ Error deleting notification:', error);
      throw error;
    }
  },

  // Clear all notifications
  clearAllNotifications: async () => {
    try {
      const response = await api.delete('/notifications');
      return response.data;
    } catch (error) {
      console.error('❌ Error clearing notifications:', error);
      throw error;
    }
  },
};
