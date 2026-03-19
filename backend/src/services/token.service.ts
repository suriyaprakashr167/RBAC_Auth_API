import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';

const prisma = new PrismaClient();

export interface TokenPayload {
  id: string;
  email: string;
  role: string;
}

export function signAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRY as jwt.SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as TokenPayload;
}

export function signRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRY as jwt.SignOptions['expiresIn'],
  });
}

export function verifyRefreshToken(token: string): TokenPayload {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as TokenPayload;
}

export async function saveRefreshToken(userId: string, token: string): Promise<void> {
  const tokenHash = await bcrypt.hash(token, 10);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  await prisma.refreshToken.create({
    data: { userId, tokenHash, expiresAt },
  });
}

export async function rotateRefreshToken(
  userId: string,
  oldToken: string,
  payload: TokenPayload
): Promise<{ accessToken: string; refreshToken: string } | null> {
  // Find all valid tokens for user
  const tokens = await prisma.refreshToken.findMany({
    where: {
      userId,
      revoked: false,
      expiresAt: { gt: new Date() },
    },
  });

  // Check if old token matches any stored hash
  let matchedToken = null;
  for (const t of tokens) {
    const matches = await bcrypt.compare(oldToken, t.tokenHash);
    if (matches) {
      matchedToken = t;
      break;
    }
  }

  if (!matchedToken) return null;

  // Revoke old token
  await prisma.refreshToken.update({
    where: { id: matchedToken.id },
    data: { revoked: true },
  });

  // Issue new tokens
  const newAccessToken = signAccessToken(payload);
  const newRefreshToken = signRefreshToken(payload);
  await saveRefreshToken(userId, newRefreshToken);

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
}

export async function revokeRefreshToken(userId: string, token: string): Promise<void> {
  const tokens = await prisma.refreshToken.findMany({
    where: {
      userId,
      revoked: false,
    },
  });

  for (const t of tokens) {
    const matches = await bcrypt.compare(token, t.tokenHash);
    if (matches) {
      await prisma.refreshToken.update({
        where: { id: t.id },
        data: { revoked: true },
      });
      break;
    }
  }
}
