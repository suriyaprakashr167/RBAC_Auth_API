import { Router } from 'express';
import passport from 'passport';
import {
  registerHandler,
  loginHandler,
  logoutHandler,
  refreshHandler,
  verifyEmailHandler,
  resendVerificationHandler,
} from '../controllers/auth.controller';
import { validate } from '../middlewares/validate';
import { verifyToken } from '../middlewares/auth';
import { authLimiter } from '../middlewares/rateLimiter';
import { registerSchema, loginSchema, resendVerificationSchema } from '../schemas/auth.schema';
import { env } from '../config/env';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), registerHandler);
router.post('/login', authLimiter, validate(loginSchema), loginHandler);
router.post('/logout', verifyToken, logoutHandler);
router.post('/refresh', refreshHandler);
router.get('/verify-email', verifyEmailHandler);
router.post('/resend-verification', authLimiter, validate(resendVerificationSchema), resendVerificationHandler);

// Google OAuth
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'], session: false }));

router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${env.FRONTEND_URL}/login?error=oauth_failed` }),
  async (req, res) => {
    try {
      const user = req.user as any;
      if (!user) {
        res.redirect(`${env.FRONTEND_URL}/login?error=oauth_failed`);
        return;
      }

      const { signAccessToken, signRefreshToken, saveRefreshToken } = await import('../services/token.service');
      const payload = { id: user.id, email: user.email, role: user.role };
      const accessToken = signAccessToken(payload);
      const refreshToken = signRefreshToken(payload);

      await saveRefreshToken(user.id, refreshToken);

      const isProd = process.env.NODE_ENV === 'production';
      res.cookie('accessToken', accessToken, {
        httpOnly: true, sameSite: 'strict', secure: isProd, maxAge: 15 * 60 * 1000,
      });
      res.cookie('refreshToken', refreshToken, {
        httpOnly: true, sameSite: 'strict', secure: isProd, maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.redirect(`${env.FRONTEND_URL}/dashboard`);
    } catch (err) {
      res.redirect(`${env.FRONTEND_URL}/login?error=oauth_failed`);
    }
  }
);

export default router;
