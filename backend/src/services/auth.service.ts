import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import {
  signAccessToken,
  signRefreshToken,
  saveRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  verifyRefreshToken,
} from './token.service';
import { sendVerificationEmail } from './email.service';

const prisma = new PrismaClient();

const SALT_ROUNDS = 12;

function setCookies(
  res: import('express').Response,
  accessToken: string,
  refreshToken: string
) {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    sameSite: 'strict',
    secure: isProd && process.env.FRONTEND_URL?.startsWith('https'),
    maxAge: 15 * 60 * 1000, // 15 min
  });
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    sameSite: 'strict',
    secure: isProd && process.env.FRONTEND_URL?.startsWith('https'),
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
}

export async function register(
  email: string,
  password: string,
  name: string,
  res: import('express').Response
) {
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    throw { status: 409, message: 'Email already registered' };
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: { email, passwordHash, name, isVerified: false, role: 'USER' },
  });

  // Create verification token
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

  await prisma.emailVerification.create({
    data: { userId: user.id, token, expiresAt },
  });

  await sendVerificationEmail(email, name, token);

  return {
    message: 'Registration successful. Please check your email to verify your account.',
    userId: user.id,
  };
}

export async function login(
  email: string,
  password: string,
  res: import('express').Response
) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash) {
    throw { status: 401, message: 'Invalid email or password' };
  }

  const validPassword = await bcrypt.compare(password, user.passwordHash);
  if (!validPassword) {
    throw { status: 401, message: 'Invalid email or password' };
  }

  if (!user.isVerified) {
    throw { status: 403, message: 'Please verify your email before logging in' };
  }

  const payload = { id: user.id, email: user.email, role: user.role };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  await saveRefreshToken(user.id, refreshToken);
  setCookies(res, accessToken, refreshToken);

  return {
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  };
}

export async function logout(userId: string, refreshToken: string, res: import('express').Response) {
  if (refreshToken) {
    await revokeRefreshToken(userId, refreshToken);
  }

  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
}

export async function refresh(oldRefreshToken: string, res: import('express').Response) {
  let payload;
  try {
    payload = verifyRefreshToken(oldRefreshToken);
  } catch {
    throw { status: 401, message: 'Invalid or expired refresh token' };
  }

  const tokenPayload = { id: payload.id, email: payload.email, role: payload.role };
  const result = await rotateRefreshToken(payload.id, oldRefreshToken, tokenPayload);

  if (!result) {
    throw { status: 401, message: 'Refresh token not found or already revoked' };
  }

  setCookies(res, result.accessToken, result.refreshToken);
  return { message: 'Token refreshed successfully' };
}

export async function verifyEmail(token: string) {
  const verification = await prisma.emailVerification.findUnique({ where: { token } });

  if (!verification) {
    throw { status: 400, message: 'Invalid verification token' };
  }
  if (verification.used) {
    throw { status: 400, message: 'Verification token already used' };
  }
  if (new Date() > verification.expiresAt) {
    throw { status: 400, message: 'Verification token has expired' };
  }

  await prisma.emailVerification.update({
    where: { id: verification.id },
    data: { used: true },
  });

  await prisma.user.update({
    where: { id: verification.userId },
    data: { isVerified: true },
  });

  return { message: 'Email verified successfully' };
}

export async function resendVerification(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    // Return success even if user not found (prevent email enumeration)
    return { message: 'If that email exists, a verification link has been sent.' };
  }

  if (user.isVerified) {
    throw { status: 400, message: 'Email is already verified' };
  }

  // Invalidate old tokens
  await prisma.emailVerification.updateMany({
    where: { userId: user.id, used: false },
    data: { used: true },
  });

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await prisma.emailVerification.create({
    data: { userId: user.id, token, expiresAt },
  });

  await sendVerificationEmail(email, user.name, token);

  return { message: 'If that email exists, a verification link has been sent.' };
}
