import { Router, type Response } from 'express';
import { db, hashPassword, verifyPassword } from '../db';
import { requireAuth, type AuthenticatedRequest } from '../auth';

export const userRouter = Router();

// 1. GET USER REGISTRATIONS ("My Tournaments")
userRouter.get('/registrations', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const raw = db.getRaw();

  const userRegs = raw.tournamentRegistrations.filter(r => r.userId === user.id);

  const enhanced = userRegs.map(reg => {
    const tournament = raw.tournaments.find(t => t.id === reg.tournamentId);
    const roomCred = raw.roomCredentials.find(rc => rc.tournamentId === reg.tournamentId);

    const nowMs = Date.now();
    const isRoomReleased = roomCred ? nowMs >= new Date(roomCred.releaseTime).getTime() : false;

    return {
      registration: reg,
      tournament: tournament || null,
      roomStatus: {
        isConfigured: !!roomCred,
        isReleased: isRoomReleased,
        releaseTime: roomCred?.releaseTime,
        matchTime: tournament?.matchDateTime,
      },
    };
  });

  // Group by status
  const upcoming = enhanced.filter(item => 
    item.tournament && ['Upcoming', 'Registration Open', 'Registration Closed', 'Starting Soon'].includes(item.tournament.status)
  );
  const live = enhanced.filter(item => 
    item.tournament && item.tournament.status === 'Live'
  );
  const completed = enhanced.filter(item => 
    item.tournament && item.tournament.status === 'Completed'
  );
  const cancelled = enhanced.filter(item => 
    item.tournament && item.tournament.status === 'Cancelled'
  );

  res.json({
    all: enhanced,
    upcoming,
    live,
    completed,
    cancelled,
  });
});

// 2. GET & UPDATE USER PROFILE
userRouter.get('/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const raw = db.getRaw();

  const profile = raw.userProfiles.find(p => p.userId === user.id);
  const gameProfiles = raw.gameProfiles.filter(gp => gp.userId === user.id);
  const wallet = raw.wallets.find(w => w.userId === user.id);
  const regCount = raw.tournamentRegistrations.filter(r => r.userId === user.id).length;

  res.json({
    user: {
      id: user.id,
      email: user.email,
      phone: user.phone,
      isVerified: user.isVerified,
      role: user.role,
      createdAt: user.createdAt,
    },
    profile,
    gameProfiles,
    wallet,
    totalRegistrations: regCount,
  });
});

userRouter.put('/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const { username, phone, bio } = req.body;
  const raw = db.getRaw();

  const profile = raw.userProfiles.find(p => p.userId === user.id);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }

  if (username && username.trim().length >= 3) {
    profile.username = username.trim();
  }

  if (bio !== undefined) {
    profile.bio = String(bio).trim();
  }

  if (phone && phone.trim().length >= 10) {
    const dbUser = raw.users.find(u => u.id === user.id);
    if (dbUser) {
      dbUser.phone = phone.trim();
      dbUser.updatedAt = new Date().toISOString();
    }
  }

  db.save();

  res.json({
    success: true,
    message: 'Profile updated successfully',
    profile,
    user: {
      id: user.id,
      email: user.email,
      phone: user.phone,
    },
  });
});

// 3. ADD OR UPDATE GAME PROFILE (BGMI / Free Fire)
userRouter.post('/game-profiles', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const { game, gameUid, inGameUsername, rank } = req.body;

  if (!game || !gameUid || !inGameUsername) {
    res.status(400).json({ error: 'Game, Game UID, and In-game username are required.' });
    return;
  }

  const validGames = ['BGMI', 'FreeFire'];
  const formattedGame = game === 'Free Fire' ? 'FreeFire' : game;
  if (!validGames.includes(formattedGame)) {
    res.status(400).json({ error: 'Invalid game selection. Must be BGMI or FreeFire.' });
    return;
  }

  const raw = db.getRaw();
  const existingIndex = raw.gameProfiles.findIndex(
    gp => gp.userId === user.id && gp.game === formattedGame
  );

  let updatedProfile;
  if (existingIndex >= 0) {
    raw.gameProfiles[existingIndex].gameUid = String(gameUid).trim();
    raw.gameProfiles[existingIndex].inGameUsername = String(inGameUsername).trim();
    if (rank) raw.gameProfiles[existingIndex].rank = String(rank).trim();
    raw.gameProfiles[existingIndex].updatedAt = new Date().toISOString();
    updatedProfile = raw.gameProfiles[existingIndex];
  } else {
    updatedProfile = {
      id: 'gp_' + Date.now(),
      userId: user.id,
      game: formattedGame as 'BGMI' | 'FreeFire',
      gameUid: String(gameUid).trim(),
      inGameUsername: String(inGameUsername).trim(),
      rank: rank ? String(rank).trim() : 'Gold',
      updatedAt: new Date().toISOString(),
    };
    raw.gameProfiles.push(updatedProfile);
  }

  db.save();

  res.json({
    success: true,
    message: `${formattedGame} profile saved successfully!`,
    gameProfile: updatedProfile,
    gameProfiles: raw.gameProfiles.filter(gp => gp.userId === user.id),
  });
});

// 4. CHANGE PASSWORD
userRouter.post('/change-password', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const { currentPassword, newPassword, confirmPassword } = req.body;

  if (!currentPassword || !newPassword) {
    res.status(400).json({ error: 'Current password and new password are required.' });
    return;
  }

  if (newPassword.length < 6) {
    res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    return;
  }

  if (confirmPassword && newPassword !== confirmPassword) {
    res.status(400).json({ error: 'New passwords do not match.' });
    return;
  }

  const raw = db.getRaw();
  const dbUser = raw.users.find(u => u.id === user.id);
  if (!dbUser) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const isCurrentValid = verifyPassword(currentPassword, dbUser.passwordHash, dbUser.salt);
  if (!isCurrentValid) {
    res.status(400).json({ error: 'Incorrect current password.' });
    return;
  }

  const { hash, salt } = hashPassword(newPassword);
  dbUser.passwordHash = hash;
  dbUser.salt = salt;
  dbUser.updatedAt = new Date().toISOString();
  db.save();

  res.json({ success: true, message: 'Password changed successfully!' });
});

// 5. NOTIFICATIONS
userRouter.get('/notifications', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const raw = db.getRaw();

  const userNotifs = raw.notifications
    .filter(n => n.userId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  res.json({ notifications: userNotifs });
});

userRouter.post('/notifications/:id/read', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const { id } = req.params;
  const raw = db.getRaw();

  const notif = raw.notifications.find(n => n.id === id && n.userId === user.id);
  if (notif) {
    notif.read = true;
    db.save();
  }

  res.json({ success: true });
});

userRouter.post('/notifications/read-all', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const raw = db.getRaw();

  raw.notifications.forEach(n => {
    if (n.userId === user.id) n.read = true;
  });
  db.save();

  res.json({ success: true, message: 'All notifications marked as read' });
});
