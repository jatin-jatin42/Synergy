import { useNotifications } from '../context/NotificationContext';

/**
 * Example 1: Using notifications in a component
 * This is the MAIN pattern to use throughout your app
 */
export const useNotificationsInComponent = () => {
  const { notifications, unreadCount } = useNotifications();

  if (!notifications || notifications.length === 0) return 'No notifications';

  return `You have ${unreadCount} unread notifications`;
};

/**
 * Example 2: Notification filtering patterns
 * How to filter notifications in your component
 */
export const exampleFilterNotifications = () => {
  const { notifications } = useNotifications();

  const unreadOnly = notifications.filter((n) => !n.read);
  const meetingNotifications = notifications.filter((n) => n.type === 'meeting');
  const taskNotifications = notifications.filter((n) =>
    ['task', 'subtask'].includes(n.type)
  );
  const chatNotifications = notifications.filter((n) =>
    ['chat', 'message'].includes(n.type)
  );
  const projectNotifications = notifications.filter((n) => n.type === 'project');
  const teamNotifications = notifications.filter((n) => n.type === 'team');

  console.log('Unread:', unreadOnly.length);
  console.log('Meetings:', meetingNotifications.length);
  console.log('Tasks:', taskNotifications.length);
  console.log('Chat:', chatNotifications.length);
  console.log('Projects:', projectNotifications.length);
  console.log('Teams:', teamNotifications.length);
};

/**
 * Example 3: Real-time notification count display
 * Perfect for bell icon badge
 */
export const exampleNotificationBadge = () => {
  const { unreadCount } = useNotifications();

  // Display badge: "9+" if more than 9, otherwise exact count
  const badgeLabel = unreadCount > 9 ? '9+' : unreadCount.toString();

  console.log('Badge label:', badgeLabel);
  return badgeLabel;
};

export const exampleMeetingNotificationFlow = () => {
  const { notifications } = useNotifications();

  // Meeting notifications appear automatically
  const meetingNotifs = notifications.filter((n) => n.type === 'meeting');
  console.log('Meeting notifications:', meetingNotifs);

  // Frontend CANNOT create notifications!
  // Backend does this via notificationEngine.ts
};

export const exampleTaskNotificationFlow = () => {
  const { notifications } = useNotifications();

  const taskNotifs = notifications.filter((n) =>
    ['task', 'subtask'].includes(n.type)
  );

  console.log('Task notifications:', taskNotifs);

  // Frontend DISPLAYS task notifications
  // Backend CREATES them via notificationEngine
};

/**
 * Example 6: Project/Team notification flow
 * BACKEND creates this - Frontend just displays it
 *
 * When team member does action:
 * 1. Backend: controller processes action
 * 2. Backend: notificationEngine creates notifications
 * 3. Backend: Emits via WebSocket
 * 4. Frontend: Shows notification in bell
 */
export const exampleProjectNotificationFlow = () => {
  const { notifications } = useNotifications();

  const projectNotifs = notifications.filter((n) =>
    ['project', 'team'].includes(n.type)
  );

  console.log('Project/Team notifications:', projectNotifs);
};

export const exampleChatMentionFlow = () => {
  const { notifications } = useNotifications();

  const chatNotifs = notifications.filter((n) =>
    ['chat', 'message'].includes(n.type)
  );

  console.log('Chat notifications:', chatNotifs);
};

export const exampleSystemNotificationFlow = () => {
  const { notifications } = useNotifications();

  const systemNotifs = notifications.filter((n) => n.type === 'system');
  console.log('System notifications:', systemNotifs);
};

export default {
  useNotificationsInComponent,
  exampleFilterNotifications,
  exampleNotificationBadge,
  exampleMeetingNotificationFlow,
  exampleTaskNotificationFlow,
  exampleProjectNotificationFlow,
  exampleChatMentionFlow,
  exampleSystemNotificationFlow,
};
