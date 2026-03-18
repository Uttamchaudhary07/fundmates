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
      color: options.color
    });

    await notification.save();
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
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
