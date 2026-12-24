import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as auth from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
const limit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, message: { message: 'Too many attempts. Try later.' } });
router.post('/register', limit, auth.register);
router.post('/login', limit, auth.login);
router.post('/forgot-password', limit, auth.forgotPassword);
router.post('/reset-password', limit, auth.resetPassword);
router.get('/me', protect, auth.me);
export default router;
