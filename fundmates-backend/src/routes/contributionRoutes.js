import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate, schemas } from '../middleware/validate.js';
import * as contributionController from '../controllers/contributionController.js';

const router = express.Router();

router.post('/', authenticate, validate(schemas.createContribution), contributionController.createContribution);
router.get('/', authenticate, contributionController.getContributions);
router.get('/:id', authenticate, contributionController.getContribution);
router.patch('/:id/verify', authenticate, authorize(['admin', 'record_keeper']), contributionController.verifyContribution);
router.patch('/:id/approve', authenticate, authorize(['admin', 'treasurer']), contributionController.approveContribution);
router.patch('/:id/reject', authenticate, authorize(['admin', 'treasurer']), contributionController.rejectContribution);

export default router;
