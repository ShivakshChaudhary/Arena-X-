import { Router, type Request, type Response } from 'express';
import { db, hashPassword, verifyPassword } from '../db';
import { generateToken, generateOtp, sendOtpEmail, requireAuth, type AuthenticatedRequest } from '../auth';
import { isUserAdminEmail } from '../adminList';
import { validateOtpAttempt } from '../../src/logic/tournamentRules';
import type { User, UserProfile, Wallet } from '../types';

export const authRouter = Router();

// 1. REGISTER
authRouter.post('/register', async (req: Request, res: Response) => {
  const { email, phone, password, confirmPassword } = req.body;

  if (!email || !phone || !password) {
    res.status(400).json({ error: 'All fields are required.' });
    return;
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  // Validate phone number
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  if (cleanPhone.length < 10) {
    res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    return;
  }

  // Validate password strength
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    return;
  }

  if (confirmPassword && password !== confirmPassword) {
    res.status(400).json({ error: 'Passwords do not match.' });
    return;
  }

  const raw = db.getRaw();
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = raw.users.find(u => u.email === normalizedEmail && u.isVerified);
  if (existingUser) {
    res.status(409).json({ error: 'An account with this email address already exists. Please login.' });
    return;
  }

  const { hash, salt } = hashPassword(password);
  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString(); // 5 minutes

  // Remove any previous pending verification for this email
  raw.otpVerifications = raw.otpVerifications.filter(v => v.email !== normalizedEmail);

  raw.otpVerifications.push({
    id: 'otp_' + Date.now(),
    email: normalizedEmail,
    otp,
    expiresAt,
    attempts: 0,
    type: 'register',
    userData: {
      phone: cleanPhone,
      passwordHash: hash,
      salt,
    },
    createdAt: new Date().toISOString(),
  });
  db.save();

  const emailResult = await sendOtpEmail(normalizedEmail, otp, 'register');

  res.json({
    success: true,
    message: 'Verification code sent to ' + normalizedEmail,
    email: normalizedEmail,
    // Return OTP for developer convenience if simulated or in dev mode
    previewOtp: emailResult.simulated ? otp : undefined,
  });
});

// 2. VERIFY OTP
authRouter.post('/verify-otp', (req: Request, res: Response) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    res.status(400).json({ error: 'Email and OTP are required.' });
    return;
  }

  const raw = db.getRaw();
  const normalizedEmail = email.trim().toLowerCase();

  const verification = raw.otpVerifications.find(v => v.email === normalizedEmail && v.type === 'register');
  if (!verification) {
    res.status(404).json({ error: 'No pending verification found. Please register again.' });
    return;
  }

  // Validate attempts & expiry using our pure logic helper
  const validation = validateOtpAttempt(verification.attempts, 5, verification.expiresAt);
  if (!validation.allowed) {
    res.status(400).json({ error: validation.error });
    return;
  }

  if (verification.otp !== otp.trim()) {
    verification.attempts += 1;
    db.save();
    const remaining = Math.max(0, 5 - verification.attempts);
    res.status(400).json({
      error: `Invalid verification code. ${remaining} attempts remaining.`,
      attemptsLeft: remaining,
    });
    return;
  }

  // Verification SUCCESS! Activate user account
  const userId = 'user_' + Date.now();
  const isAdminUser = isUserAdminEmail(normalizedEmail);
  const newUser: User = {
    id: userId,
    email: normalizedEmail,
    phone: verification.userData?.phone || '',
    passwordHash: verification.userData?.passwordHash || '',
    salt: verification.userData?.salt || '',
    isVerified: true,
    role: isAdminUser ? 'admin' : 'user',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const defaultUsername = normalizedEmail.split('@')[0];
  const newProfile: UserProfile = {
    userId,
    username: defaultUsername,
    totalEarnings: 0,
    matchesPlayed: 0,
    matchesWon: 0,
  };

  const newWallet: Wallet = {
    id: 'wal_' + userId,
    userId,
    balance: 0, // Initial wallet balance is strictly ₹0 (no unauthorized free credit)
    currency: 'INR',
    updatedAt: new Date().toISOString(),
  };

  // Create session
  const token = generateToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(); // 7 days

  raw.users.push(newUser);
  raw.userProfiles.push(newProfile);
  raw.wallets.push(newWallet);
  raw.sessions.push({
    token,
    userId,
    role: newUser.role,
    expiresAt,
  });

  // Welcome notification
  raw.notifications.push({
    id: 'notif_' + Date.now(),
    userId,
    title: 'Welcome to Arena X!',
    message: 'Your account is verified. Complete your BGMI or Free Fire game profile to join tournaments.',
    type: 'system',
    read: false,
    createdAt: new Date().toISOString(),
  });

  // Clean up OTP record
  raw.otpVerifications = raw.otpVerifications.filter(v => v.id !== verification.id);
  db.save();

  res.json({
    success: true,
    token,
    user: {
      id: newUser.id,
      email: newUser.email,
      phone: newUser.phone,
      role: newUser.role,
      isVerified: true,
    },
    profile: newProfile,
    gameProfiles: [],
  });
});

// 3. RESEND OTP
authRouter.post('/resend-otp', async (req: Request, res: Response) => {
  const { email } = req.body;

  if (!email) {
    res.status(400).json({ error: 'Email is required.' });
    return;
  }

  const raw = db.getRaw();
  const normalizedEmail = email.trim().toLowerCase();

  const verification = raw.otpVerifications.find(v => v.email === normalizedEmail);
  if (!verification) {
    res.status(404).json({ error: 'No verification in progress. Please register.' });
    return;
  }

  // Check cooldown (30 seconds)
  const createdMs = new Date(verification.createdAt).getTime();
  const nowMs = Date.now();
  if (nowMs - createdMs < 30 * 1000) {
    const waitSec = Math.ceil((30 * 1000 - (nowMs - createdMs)) / 1000);
    res.status(429).json({ error: `Please wait ${waitSec}s before requesting a new code.` });
    return;
  }

  const newOtp = generateOtp();
  verification.otp = newOtp;
  verification.expiresAt = new Date(nowMs + 5 * 60 * 1000).toISOString();
  verification.attempts = 0;
  verification.createdAt = new Date().toISOString();
  db.save();

  const emailRes = await sendOtpEmail(normalizedEmail, newOtp, verification.type);

  res.json({
    success: true,
    message: 'New verification code sent.',
    previewOtp: emailRes.simulated ? newOtp : undefined,
  });
});

// 4. LOGIN
authRouter.post('/login', (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const raw = db.getRaw();
  const normalizedEmail = email.trim().toLowerCase();

  let user = raw.users.find(u => u.email === normalizedEmail);
  if (!user && isUserAdminEmail(normalizedEmail)) {
    const adminMasterPass = process.env.ADMIN_PASSWORD || 'admin123';
    const { hash, salt } = hashPassword(adminMasterPass);
    const userId = 'user_admin_' + normalizedEmail.replace(/[^a-zA-Z0-9]/g, '_');
    user = {
      id: userId,
      email: normalizedEmail,
      phone: '9876543210',
      passwordHash: hash,
      salt,
      isVerified: true,
      role: 'admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    raw.users.push(user);
    raw.userProfiles.push({
      userId,
      username: normalizedEmail.split('@')[0],
      totalEarnings: 0,
      matchesPlayed: 0,
      matchesWon: 0,
    });
    raw.wallets.push({
      id: 'wal_' + userId,
      userId,
      balance: 0,
      currency: 'INR',
      updatedAt: new Date().toISOString(),
    });
    db.save();
  }

  if (!user) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  let isValid = verifyPassword(password, user.passwordHash, user.salt);
  if (!isValid && isUserAdminEmail(normalizedEmail)) {
    const adminMasterPass = process.env.ADMIN_PASSWORD || 'admin123';
    if (password === adminMasterPass) {
      isValid = true;
    }
  }

  if (!isValid) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (!user.isVerified) {
    res.status(403).json({
      error: 'Account email is not verified. Please verify your email before logging in.',
      needsVerification: true,
      email: user.email,
    });
    return;
  }

  // Ensure administrator role if email matches authorized admin roster
  if (isUserAdminEmail(normalizedEmail)) {
    user.role = 'admin';
  }

  const token = generateToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

  raw.sessions.push({
    token,
    userId: user.id,
    role: user.role,
    expiresAt,
  });
  db.save();

  const profile = raw.userProfiles.find(p => p.userId === user.id);
  const gameProfiles = raw.gameProfiles.filter(gp => gp.userId === user.id);
  const wallet = raw.wallets.find(w => w.userId === user.id);

  res.json({
    success: true,
    token,
    user: {
      id: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isVerified: user.isVerified,
    },
    profile,
    gameProfiles,
    wallet,
  });
});

// 5. GET ME
authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const raw = db.getRaw();

  if (isUserAdminEmail(user.email)) {
    user.role = 'admin';
  }

  const profile = raw.userProfiles.find(p => p.userId === user.id);
  const gameProfiles = raw.gameProfiles.filter(gp => gp.userId === user.id);
  const wallet = raw.wallets.find(w => w.userId === user.id);
  const unreadNotifs = raw.notifications.filter(n => n.userId === user.id && !n.read).length;

  res.json({
    user: {
      id: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isVerified: user.isVerified,
    },
    profile,
    gameProfiles,
    wallet,
    unreadNotificationsCount: unreadNotifs,
  });
});

// 6. LOGOUT
authRouter.post('/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const raw = db.getRaw();
  raw.sessions = raw.sessions.filter(s => s.token !== req.sessionToken);
  db.save();
  res.json({ success: true, message: 'Logged out successfully.' });
});

// 7. FORGOT PASSWORD
authRouter.post('/forgot-password', async (req: Request, res: Response) => {
  const { email } = req.body;
  if (!email) {
    res.status(400).json({ error: 'Email is required.' });
    return;
  }

  const raw = db.getRaw();
  const normalizedEmail = email.trim().toLowerCase();
  const user = raw.users.find(u => u.email === normalizedEmail);

  if (!user) {
    // For security, don't disclose whether user exists
    res.json({ success: true, message: 'If this email is registered, a password reset code has been sent.' });
    return;
  }

  const otp = generateOtp();
  raw.otpVerifications = raw.otpVerifications.filter(v => v.email !== normalizedEmail);
  raw.otpVerifications.push({
    id: 'otp_fp_' + Date.now(),
    email: normalizedEmail,
    otp,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    attempts: 0,
    type: 'forgot_password',
    createdAt: new Date().toISOString(),
  });
  db.save();

  const emailRes = await sendOtpEmail(normalizedEmail, otp, 'forgot_password');

  res.json({
    success: true,
    message: 'Password reset code sent to your email.',
    previewOtp: emailRes.simulated ? otp : undefined,
  });
});

// 8. RESET PASSWORD
authRouter.post('/reset-password', (req: Request, res: Response) => {
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) {
    res.status(400).json({ error: 'All fields are required.' });
    return;
  }

  if (newPassword.length < 6) {
    res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    return;
  }

  const raw = db.getRaw();
  const normalizedEmail = email.trim().toLowerCase();
  const verification = raw.otpVerifications.find(v => v.email === normalizedEmail && v.type === 'forgot_password');

  if (!verification) {
    res.status(404).json({ error: 'Reset request not found or expired. Please submit again.' });
    return;
  }

  const validation = validateOtpAttempt(verification.attempts, 5, verification.expiresAt);
  if (!validation.allowed) {
    res.status(400).json({ error: validation.error });
    return;
  }

  if (verification.otp !== otp.trim()) {
    verification.attempts += 1;
    db.save();
    res.status(400).json({ error: 'Invalid verification code.' });
    return;
  }

  const user = raw.users.find(u => u.email === normalizedEmail);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const { hash, salt } = hashPassword(newPassword);
  user.passwordHash = hash;
  user.salt = salt;
  user.updatedAt = new Date().toISOString();

  // Invalidate previous sessions
  raw.sessions = raw.sessions.filter(s => s.userId !== user.id);
  raw.otpVerifications = raw.otpVerifications.filter(v => v.id !== verification.id);
  db.save();

  res.json({ success: true, message: 'Password updated successfully. You can now login.' });
});
