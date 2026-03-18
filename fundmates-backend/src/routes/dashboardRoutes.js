import express from 'express';
import { authenticate } from '../middleware/auth.js';
import * as dashboardController from '../controllers/dashboardController.js';

const router = express.Router();

router.get('/stats', authenticate, dashboardController.getDashboardStats);
router.get('/loans', authenticate, dashboardController.getLoanStats);
router.get('/contributions', authenticate, dashboardController.getContributionStats);

export default router;
