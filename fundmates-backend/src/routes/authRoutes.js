import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate, schemas } from '../middleware/validate.js';
import * as authController from '../controllers/authController.js';

const router = express.Router();

router.post('/register', validate(schemas.registerUser), authController.register);
router.post('/login', validate(schemas.loginUser), authController.login);
router.get('/me', authenticate, authController.getMe);
router.patch('/profile', authenticate, authController.updateProfile);
router.patch('/change-password', authenticate, authController.changePassword);

export default router;
