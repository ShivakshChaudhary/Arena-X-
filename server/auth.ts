import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { Resend } from 'resend';
import { db } from './db';
import type { User, Session } from './types';

export interface AuthenticatedRequest extends Request {
  user?: User;
  sessionToken?: string;
}

import { ADMIN_EMAILS, isUserAdminEmail } from './adminList';
export { ADMIN_EMAILS, isUserAdminEmail };

const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;

export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Sends OTP via Resend API
 */
export async function sendOtpEmail(
  email: string,
  otp: string,
  type: 'register' | 'forgot_password'
): Promise<{ success: boolean; simulated: boolean; error?: string }> {
  const fromEmail = process.env.EMAIL_FROM || 'Arena X <onboarding@resend.dev>';
  const subject = type === 'register' 
    ? 'Verify Your Arena X Account - 6-Digit OTP' 
    : 'Reset Your Arena X Password - Security OTP';

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #050505; color: #ffffff; padding: 36px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.1); max-width: 520px; margin: 0 auto;">
      <div style="margin-bottom: 24px;">
        <span style="font-weight: 900; font-size: 20px; color: #f28b4b; letter-spacing: -0.5px;">ARENA X</span>
      </div>
      <h2 style="color: #ffffff; margin-top: 0; font-size: 20px; font-weight: 700;">Account Verification</h2>
      <p style="color: #b2b6bd; font-size: 14px; line-height: 1.5;">Enter the following one-time code to activate your esports competitive profile. Do not share this code with anyone.</p>
      
      <div style="background-color: #111111; border: 1px solid rgba(242,139,75,0.3); padding: 18px 28px; font-size: 34px; font-weight: 900; letter-spacing: 8px; color: #f28b4b; text-align: center; border-radius: 8px; margin: 24px 0; font-family: monospace;">
        ${otp}
      </div>
      
      <p style="color: #858a94; font-size: 12px; line-height: 1.4;">This security code will expire in <strong>5 minutes</strong>. If you did not request this verification, you can safely disregard this email.</p>
      
      <div style="margin-top: 32px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.08); font-size: 11px; color: #666666;">
        © ${new Date().getFullYear()} Arena X Esports Platform. All rights reserved.
      </div>
    </div>
  `;

  if (!resend) {
    console.log(`✉️ [Resend Simulated] Sent ${type} code to ${email}: ${otp} (Set RESEND_API_KEY in .env to deliver real emails via Resend)`);
    return { success: true, simulated: true };
  }

  try {
    const response = await resend.emails.send({
      from: fromEmail,
      to: [email],
      subject,
      html,
    });

    if (response.error) {
      console.warn('⚠️ [Resend API Error]:', response.error.message);
      return { success: true, simulated: true, error: response.error.message };
    }

    console.log(`✉️ [Resend] Live OTP email successfully dispatched to ${email} (Message ID: ${response.data?.id})`);
    return { success: true, simulated: false };
  } catch (err: any) {
    console.warn('⚠️ [Resend Network Exception]:', err.message);
    return { success: true, simulated: true, error: err.message };
  }
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }

  const raw = db.getRaw();
  const session = raw.sessions.find(s => s.token === token);
  if (!session) {
    res.status(401).json({ error: 'Session expired or invalid.' });
    return;
  }

  if (new Date(session.expiresAt).getTime() < Date.now()) {
    raw.sessions = raw.sessions.filter(s => s.token !== token);
    db.save();
    res.status(401).json({ error: 'Session expired. Please log in again.' });
    return;
  }

  const user = raw.users.find(u => u.id === session.userId);
  if (!user) {
    res.status(401).json({ error: 'User account not found.' });
    return;
  }

  req.user = user;
  req.sessionToken = token;
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.user && isUserAdminEmail(req.user.email)) {
      req.user.role = 'admin';
    }
    if (req.user?.role !== 'admin') {
      res.status(403).json({ error: 'Access denied. Administrator privileges required.' });
      return;
    }
    next();
  });
}
