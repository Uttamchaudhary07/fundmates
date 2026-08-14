import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import * as roleController from '../controllers/roleController.js';

const router = express.Router();

router.get('/available', authenticate, roleController.getAvailableRoles);
router.get('/users', authenticate, authorize(['platform_admin']), roleController.getUsersWithRoles);
router.get('/user/:userId', authenticate, authorize(['platform_admin']), roleController.getUserRoles);
router.put('/user/:userId', authenticate, authorize(['platform_admin']), roleController.updateUserRoles);
router.post('/user/:userId/assign', authenticate, authorize(['platform_admin']), roleController.assignRole);
router.delete('/user/:userId/remove', authenticate, authorize(['platform_admin']), roleController.removeRole);

export default router;
