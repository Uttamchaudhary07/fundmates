import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import * as memberController from '../controllers/memberController.js';

const router = express.Router();

router.get('/', authenticate, memberController.getAllMembers);
router.post('/', authenticate, authorize(['admin']), memberController.createMember);
router.get('/:id', authenticate, memberController.getMember);
router.patch('/:id', authenticate, authorize(['admin']), memberController.updateMember);
router.delete('/:id', authenticate, authorize(['admin']), memberController.deleteMember);

export default router;
