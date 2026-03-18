import express from 'express';
import { authenticate } from '../middleware/auth.js';
import * as notificationController from '../controllers/notificationController.js';

const router = express.Router();

router.get('/', authenticate, notificationController.getMyNotifications);
router.get('/unread', authenticate, notificationController.getUnreadNotifications);
router.patch('/:id/read', authenticate, notificationController.markNotificationAsRead);
router.patch('/read-all', authenticate, notificationController.markAllNotificationsAsRead);

export default router;
