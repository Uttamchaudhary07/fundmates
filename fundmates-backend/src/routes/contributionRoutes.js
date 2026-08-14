import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate, schemas } from '../middleware/validate.js';
import * as contributionController from '../controllers/contributionController.js';

const router = express.Router();

router.post('/', authenticate, validate(schemas.createContribution), contributionController.createContribution);
router.get('/', authenticate, contributionController.getContributions);
router.get('/:id', authenticate, contributionController.getContribution);
router.patch('/:id/verify', authenticate, authorize(['treasurer']), contributionController.verifyContribution);
router.patch('/:id/reject', authenticate, authorize(['treasurer']), (req, res, next) => {
  req.body.action = 'rejected';
  contributionController.verifyContribution(req, res, next);
});

export default router;
