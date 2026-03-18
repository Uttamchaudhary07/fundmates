import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate, schemas } from '../middleware/validate.js';
import * as loanController from '../controllers/loanController.js';

const router = express.Router();

router.post('/', authenticate, validate(schemas.createLoan), loanController.createLoan);
router.get('/', authenticate, loanController.getLoans);
router.get('/:id', authenticate, loanController.getLoan);
router.patch('/:id/approve', authenticate, authorize(['admin', 'treasurer']), loanController.approveLoan);
router.patch('/:id/reject', authenticate, authorize(['admin', 'treasurer']), loanController.rejectLoan);
router.patch('/:id/disburse', authenticate, authorize(['admin', 'treasurer']), loanController.disburseLoan);
router.post('/check-overdue', authenticate, authorize(['admin', 'treasurer']), loanController.checkOverdueLoans);

export default router;
