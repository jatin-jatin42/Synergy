import express, { Request, Response } from 'express';
import { register, login } from '../controllers/auth.controller';
import { protect, adminOnly, managerOnly } from '../middleware/auth.middleware';
import { Router } from 'express';
import passport from '../config/googlelogin';
import jwt from 'jsonwebtoken';

// Inline module augmentation to fix `req.user` error locally
declare module 'express-serve-static-core' {
  interface Request {
    user?: {
      id: string;
      role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';
    };
  }
}

const router = express.Router();

// Public routes
router.post('/login', login);
router.post('/register', register);

// Google Sign In routes
router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

// Step 2: Google redirects back here
router.get(
  '/google/callback',
  passport.authenticate('google', { session: true, failureRedirect: '/login-failed' }),
  (req: any, res) => {
    const user = req.user;

    const payload = { id: user._id.toString(), role: user.role };
    const expiresIn = process.env.JWT_EXPIRES_IN ?? '7d';

    const token = jwt.sign(
      payload,
      process.env.JWT_SECRET as string,
      { expiresIn } as any
    );

    // Redirect to frontend with token in query
    const redirectUrl = `${process.env.FRONTEND_URL}/auth/google/success?token=${token}`;
    return res.redirect(redirectUrl);
  }
);

// Manager-only routes
router.get('/manager/dashboard', protect, managerOnly, (req: Request, res: Response) => {
  res.json({ msg: 'Manager dashboard', userId: req.user?.id });
});

export default router;
