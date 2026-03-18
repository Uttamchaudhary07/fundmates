import * as notificationService from '../services/notificationService.js';
import { ApiError } from '../middleware/errorHandler.js';

export const getMyNotifications = async (req, res, next) => {
  try {
    const { limit = 20, skip = 0 } = req.query;

    const notifications = await notificationService.getNotifications(
      req.user.userId,
      Number(limit),
      Number(skip)
    );

    const unreadCount = await notificationService.getUnreadCount(req.user.userId);

    res.json({
      success: true,
      data: { notifications, unreadCount }
    });
  } catch (error) {
    next(error);
  }
};

export const getUnreadNotifications = async (req, res, next) => {
  try {
    const notifications = await notificationService.getUnreadNotifications(req.user.userId);
    const unreadCount = notifications.length;

    res.json({
      success: true,
      data: { notifications, unreadCount }
    });
  } catch (error) {
    next(error);
  }
};

export const markNotificationAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;

    const notification = await notificationService.markAsRead(id);

    if (!notification) {
      throw new ApiError(404, 'Notification not found');
    }

    // Verify ownership
    if (notification.userId.toString() !== req.user.userId) {
      throw new ApiError(403, 'Not authorized to update this notification');
    }

    res.json({
      success: true,
      message: 'Notification marked as read',
      data: { notification }
    });
  } catch (error) {
    next(error);
  }
};

export const markAllNotificationsAsRead = async (req, res, next) => {
  try {
    await notificationService.markAllAsRead(req.user.userId);

    res.json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    next(error);
  }
};
