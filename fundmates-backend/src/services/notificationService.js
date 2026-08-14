import Notification from '../models/Notification.js';

export const notifyUser = async (userId, message, options = {}) => {
  try {
    const notification = new Notification({
      userId,
      message,
      title: options.title || 'Notification',
      type: options.type || 'system_announcement',
      relatedId: options.relatedId,
      relatedModel: options.relatedModel,
      actionUrl: options.actionUrl,
      icon: options.icon,
      color: options.color,
      channel: options.channel || 'in_app',
      scheduledAt: options.scheduledAt || null,
      sentAt: options.scheduledAt ? null : new Date()
    });

    await notification.save();
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
};

export const scheduleRoleReminderCadence = async ({
  userId,
  title,
  message,
  type,
  relatedId = null,
  relatedModel = null,
  dueDate
}) => {
  const offsets = [7, 3, 1, 0, -1];
  const now = new Date();

  const notifications = offsets
    .map((offset) => {
      const scheduledAt = new Date(dueDate);
      scheduledAt.setDate(scheduledAt.getDate() - offset);
      if (scheduledAt < now) return null;

      return {
        userId,
        title,
        message: `${message} (${offset >= 0 ? `${offset}d before due` : `${Math.abs(offset)}d overdue`})`,
        type,
        relatedId,
        relatedModel,
        channel: 'in_app',
        scheduledAt
      };
    })
    .filter(Boolean);

  if (notifications.length > 0) {
    await Notification.insertMany(notifications);
  }

  return notifications.length;
};

export const getUnreadNotifications = async (userId) => {
  return await Notification.find({ userId, isRead: false })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate('relatedId');
};

export const getNotifications = async (userId, limit = 20, skip = 0) => {
  return await Notification.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip)
    .populate('relatedId');
};

export const markAsRead = async (notificationId) => {
  return await Notification.findByIdAndUpdate(
    notificationId,
    { isRead: true, readAt: new Date() },
    { new: true }
  );
};

export const markAllAsRead = async (userId) => {
  return await Notification.updateMany(
    { userId, isRead: false },
    { isRead: true, readAt: new Date() }
  );
};

export const getUnreadCount = async (userId) => {
  return await Notification.countDocuments({ userId, isRead: false });
};
