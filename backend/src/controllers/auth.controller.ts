import { Request, Response } from 'express';
import * as authService from '../services/auth.service';

export async function registerHandler(req: Request, res: Response): Promise<void> {
  try {
    const { email, password, name } = req.body;
    const result = await authService.register(email, password, name, res);
    res.status(201).json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message || 'Registration failed' });
  }
}

export async function loginHandler(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body;
    const result = await authService.login(email, password, res);
    res.status(200).json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message || 'Login failed' });
  }
}

export async function logoutHandler(req: Request, res: Response): Promise<void> {
  try {
    const refreshToken = req.cookies?.refreshToken || '';
    const userId = req.user?.id || '';
    await authService.logout(userId, refreshToken, res);
    res.status(200).json({ message: 'Logged out successfully' });
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message || 'Logout failed' });
  }
}

export async function refreshHandler(req: Request, res: Response): Promise<void> {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      res.status(401).json({ error: 'Refresh token required' });
      return;
    }
    const result = await authService.refresh(refreshToken, res);
    res.status(200).json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message || 'Token refresh failed' });
  }
}

export async function verifyEmailHandler(req: Request, res: Response): Promise<void> {
  try {
    const { token } = req.query as { token: string };
    if (!token) {
      res.status(400).json({ error: 'Token is required' });
      return;
    }
    const result = await authService.verifyEmail(token);
    res.status(200).json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message || 'Email verification failed' });
  }
}

export async function resendVerificationHandler(req: Request, res: Response): Promise<void> {
  try {
    const { email } = req.body;
    const result = await authService.resendVerification(email);
    res.status(200).json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message || 'Resend failed' });
  }
}
