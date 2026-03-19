import nodemailer from 'nodemailer';
import { env } from '../config/env';

let transporter: nodemailer.Transporter;

async function getTransporter() {
  if (transporter) return transporter;

  if (env.NODE_ENV === 'development' && env.SMTP_USER === 'your_ethereal_user') {
    // Create Ethereal test account automatically in development
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log('Ethereal SMTP auto-configured:', testAccount.user);
  } else {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }

  return transporter;
}

export async function sendVerificationEmail(email: string, name: string, token: string) {
  const transport = await getTransporter();
  const verifyUrl = `${env.FRONTEND_URL}/verify-email?token=${token}`;

  const info = await transport.sendMail({
    from: `"Auth RBAC System" <noreply@auth-rbac.dev>`,
    to: email,
    subject: 'Verify your email address',
    html: `
      <div style="font-family: 'JetBrains Mono', monospace; background: #0a0e1a; color: #e2e8f0; padding: 40px; border-radius: 8px;">
        <h2 style="color: #00d4ff; margin-bottom: 8px;">Email Verification</h2>
        <p>Hello <strong>${name}</strong>,</p>
        <p>Click the button below to verify your email address. This link expires in <strong>24 hours</strong>.</p>
        <a href="${verifyUrl}" style="display:inline-block; background:#00d4ff; color:#0a0e1a; padding:12px 24px; border-radius:6px; text-decoration:none; font-weight:bold; margin: 20px 0;">
          Verify Email
        </a>
        <p style="color: #64748b; font-size: 12px;">If you didn't create an account, ignore this email.</p>
        <p style="color: #64748b; font-size: 12px;">Link: ${verifyUrl}</p>
      </div>
    `,
  });

  if (env.NODE_ENV === 'development') {
    console.log('Verification email preview URL:', nodemailer.getTestMessageUrl(info));
  }
}
