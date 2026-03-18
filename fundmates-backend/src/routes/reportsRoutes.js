import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import * as reportsController from '../controllers/reportsController.js';

const router = express.Router();

router.get('/loans', authenticate, authorize(['admin', 'record_keeper', 'treasurer']), reportsController.generateLoanReport);
router.get('/contributions', authenticate, authorize(['admin', 'record_keeper', 'treasurer']), reportsController.generateContributionReport);
router.get('/members', authenticate, authorize(['admin', 'record_keeper']), reportsController.generateMemberReport);

export default router;
