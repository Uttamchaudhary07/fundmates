import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate, schemas } from '../middleware/validate.js';
import * as loanController from '../controllers/loanController.js';

const router = express.Router();

router.post('/', authenticate, validate(schemas.createLoan), loanController.createLoan);
router.get('/', authenticate, loanController.getLoans);
router.get('/:id', authenticate, loanController.getLoan);
router.patch('/:id/guarantors/approve', authenticate, loanController.approveGuarantor);
router.patch('/:id/guarantors/reject', authenticate, loanController.rejectGuarantor);
router.patch('/:id/approve', authenticate, authorize(['community_admin', 'treasurer']), loanController.approveLoan);
router.patch('/:id/reject', authenticate, authorize(['community_admin', 'treasurer']), loanController.rejectLoan);
router.patch('/:id/disburse', authenticate, authorize(['community_admin', 'treasurer']), loanController.disburseLoan);
router.post('/:id/payments', authenticate, validate(schemas.submitLoanPayment), loanController.submitLoanPayment);
router.patch('/payments/:paymentId/verify', authenticate, authorize(['treasurer']), loanController.verifyLoanPayment);
router.patch('/payments/:paymentId/reject', authenticate, authorize(['treasurer']), (req, res, next) => {
  req.body.action = 'rejected';
  loanController.verifyLoanPayment(req, res, next);
});
router.post('/check-overdue', authenticate, authorize(['community_admin', 'treasurer']), loanController.checkOverdueLoans);

export default router;
