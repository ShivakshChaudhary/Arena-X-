import { Router, type Request, type Response } from 'express';
import { db } from '../db';
import { requireAuth, type AuthenticatedRequest } from '../auth';
import { calculateCouponDiscount, canAccessRoomCredentials } from '../../src/logic/tournamentRules';
import type { Tournament, TournamentRegistration, Payment } from '../types';

export const tournamentRouter = Router();

export function normalizeTournament(t: any): Tournament {
  const id = t.id || t._id?.toString() || ('tourn_' + Math.random().toString(36).slice(2));
  const rawGame = String(t.game || 'BGMI').trim();
  const game = (rawGame.toLowerCase().includes('free') || rawGame === 'FreeFire') ? 'FreeFire' : 'BGMI';
  const prizePool = Number(t.prizePool ?? t.poolPrice ?? 5000);
  const firstPrize = Number(t.firstPrize ?? (prizePool * 0.5));
  const perKillReward = Number(t.perKillReward ?? t.prizePerKill ?? 25);
  const matchDateTime = t.matchDateTime || t.startDate || new Date(Date.now() + 24 * 3600 * 1000).toISOString();
  const registrationDeadline = t.registrationDeadline || new Date(new Date(matchDateTime).getTime() - 6 * 3600 * 1000).toISOString();
  const title = t.title || `${game === 'BGMI' ? 'BGMI Pro Battle Royale' : 'Free Fire Squad War'} - ${t.map || 'Bermuda'}`;
  const organizer = t.organizer || t.tournamentOrganizer || 'Arena X Pro League';
  const rawMode = t.matchType || t.teamMode || 'Squad';
  const matchType = (rawMode.charAt(0).toUpperCase() + rawMode.slice(1).toLowerCase()) as 'Solo' | 'Duo' | 'Squad';
  const bannerImage = t.bannerImage || (game === 'BGMI'
    ? 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80'
    : 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&q=80');

  return {
    id,
    title,
    game,
    organizer,
    entryFee: Number(t.entryFee || 50),
    prizePool,
    firstPrize,
    perKillReward,
    matchType,
    map: t.map || (game === 'BGMI' ? 'Erangel' : 'Bermuda'),
    minSlots: Number(t.minSlots || t.minTeams || 10),
    maxSlots: Number(t.maxSlots || 100),
    registeredCount: Number(t.registeredCount || 0),
    registrationDeadline,
    matchDateTime,
    status: t.status || 'Registration Open',
    bannerImage,
    rules: Array.isArray(t.rules) && t.rules.length > 0 ? t.rules : [
      'Mobile phones only. Emulators strictly prohibited.',
      'Room credentials release 20 minutes prior to kickoff.',
      'Maintain fair play. Teaming or hacks result in permanent ban.'
    ],
    description: t.description || `Official ${game} esports championship tournament organized by ${organizer}.`,
    prizeDistribution: Array.isArray(t.prizeDistribution) && t.prizeDistribution.length > 0 ? t.prizeDistribution : [
      { position: 1, reward: firstPrize, percentage: 50 },
      { position: 2, reward: Math.round(prizePool * 0.3), percentage: 30 },
      { position: 3, reward: Math.round(prizePool * 0.2), percentage: 20 },
    ],
    createdAt: t.createdAt || new Date().toISOString(),
  };
}

// 1. GET ALL TOURNAMENTS
tournamentRouter.get('/', (req: Request, res: Response) => {
  const { game, status, search } = req.query;
  const raw = db.getRaw();

  let list = (raw.tournaments || []).map(normalizeTournament);

  if (game && game !== 'ALL') {
    list = list.filter(t => t.game.toLowerCase() === String(game).toLowerCase());
  }

  if (status && status !== 'ALL') {
    list = list.filter(t => t.status.toLowerCase() === String(status).toLowerCase());
  }

  if (search && typeof search === 'string' && search.trim()) {
    const q = search.toLowerCase().trim();
    list = list.filter(t =>
      t.title.toLowerCase().includes(q) ||
      t.organizer.toLowerCase().includes(q) ||
      t.map.toLowerCase().includes(q)
    );
  }

  // Sort: Registration Open first, then Starting Soon, then Upcoming, then Live, then Completed
  const statusWeight: Record<string, number> = {
    'Registration Open': 1,
    'Starting Soon': 2,
    'Upcoming': 3,
    'Live': 4,
    'Registration Closed': 5,
    'Completed': 6,
    'Cancelled': 7,
  };

  list.sort((a, b) => (statusWeight[a.status] || 99) - (statusWeight[b.status] || 99));

  res.json({ tournaments: list });
});

// 2. GET TOURNAMENT DETAILS
tournamentRouter.get('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const raw = db.getRaw();

  const rawTourn = raw.tournaments.find(t => t.id === id || (t as any)._id?.toString() === id);
  if (!rawTourn) {
    res.status(404).json({ error: 'Tournament not found' });
    return;
  }
  const tournament = normalizeTournament(rawTourn);

  // Get public participants list
  const registrations = raw.tournamentRegistrations
    .filter(r => r.tournamentId === id)
    .map(r => ({
      registrationId: r.registrationId,
      inGameUsername: r.inGameUsername,
      slotNumber: r.slotNumber,
      registeredAt: r.createdAt,
    }));

  // Check if results exist
  const result = raw.tournamentResults.find(r => r.tournamentId === id && r.isPublished);

  // Check if auth token present to indicate whether current user is joined
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  let userRegistration: TournamentRegistration | undefined;

  if (token) {
    const session = raw.sessions.find(s => s.token === token);
    if (session) {
      userRegistration = raw.tournamentRegistrations.find(
        r => r.tournamentId === id && r.userId === session.userId
      );
    }
  }

  res.json({
    tournament,
    participants: registrations,
    result: result || null,
    isUserRegistered: !!userRegistration,
    userRegistration: userRegistration || null,
  });
});

// 3. VALIDATE COUPON
tournamentRouter.post('/:id/validate-coupon', (req: Request, res: Response) => {
  const { id } = req.params;
  const { couponCode } = req.body;

  const raw = db.getRaw();
  const tournament = raw.tournaments.find(t => t.id === id);
  if (!tournament) {
    res.status(404).json({ error: 'Tournament not found' });
    return;
  }

  if (!couponCode || typeof couponCode !== 'string') {
    res.status(400).json({ error: 'Coupon code is required' });
    return;
  }

  const cleanCode = couponCode.trim().toUpperCase();
  const coupon = raw.coupons.find(c => c.code === cleanCode);

  const result = calculateCouponDiscount(tournament.entryFee, coupon);

  if (!result.isValid) {
    res.status(400).json({
      isValid: false,
      error: result.error || 'Invalid coupon code',
    });
    return;
  }

  res.json({
    isValid: true,
    code: cleanCode,
    originalFee: tournament.entryFee,
    discountAmount: result.discount,
    finalAmount: result.finalAmount,
    message: result.finalAmount === 0 
      ? '🎉 100% discount applied! Free registration unlocked.'
      : `₹${result.discount} discount applied successfully!`,
  });
});

// 4. REGISTER FOR TOURNAMENT
tournamentRouter.post('/:id/register', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { couponCode, gameUid, inGameUsername, paymentMethod } = req.body;
  const user = req.user!;
  const raw = db.getRaw();

  const tournament = raw.tournaments.find(t => t.id === id);
  if (!tournament) {
    res.status(404).json({ error: 'Tournament not found' });
    return;
  }

  if (tournament.status !== 'Registration Open') {
    res.status(400).json({ error: `Registration is not open for this tournament (Status: ${tournament.status})` });
    return;
  }

  if (tournament.registeredCount >= tournament.maxSlots) {
    res.status(400).json({ error: 'Tournament is full. All slots have been booked.' });
    return;
  }

  // Prevent duplicate registration
  const alreadyJoined = raw.tournamentRegistrations.find(
    r => r.tournamentId === id && r.userId === user.id
  );
  if (alreadyJoined) {
    res.status(409).json({
      error: 'You are already registered for this tournament!',
      registrationId: alreadyJoined.registrationId,
    });
    return;
  }

  // Verify game profile UID and inGameUsername
  let effectiveGameUid = gameUid;
  let effectiveUsername = inGameUsername;

  if (!effectiveGameUid || !effectiveUsername) {
    const existingProfile = raw.gameProfiles.find(
      gp => gp.userId === user.id && gp.game.toLowerCase() === tournament.game.toLowerCase()
    );
    if (existingProfile) {
      effectiveGameUid = existingProfile.gameUid;
      effectiveUsername = existingProfile.inGameUsername;
    }
  }

  if (!effectiveGameUid || !effectiveUsername) {
    res.status(400).json({
      error: `Please enter your ${tournament.game} Game UID and In-Game Username to proceed.`,
    });
    return;
  }

  // Save/update game profile for convenience
  const existingGpIndex = raw.gameProfiles.findIndex(
    gp => gp.userId === user.id && gp.game.toLowerCase() === tournament.game.toLowerCase()
  );
  if (existingGpIndex >= 0) {
    raw.gameProfiles[existingGpIndex].gameUid = effectiveGameUid;
    raw.gameProfiles[existingGpIndex].inGameUsername = effectiveUsername;
    raw.gameProfiles[existingGpIndex].updatedAt = new Date().toISOString();
  } else {
    raw.gameProfiles.push({
      id: 'gp_' + Date.now(),
      userId: user.id,
      game: tournament.game,
      gameUid: effectiveGameUid,
      inGameUsername: effectiveUsername,
      updatedAt: new Date().toISOString(),
    });
  }

  // Server-side calculation of entry fee & discount
  let appliedCoupon = null;
  if (couponCode && typeof couponCode === 'string') {
    const cleanCode = couponCode.trim().toUpperCase();
    appliedCoupon = raw.coupons.find(c => c.code === cleanCode) || null;
  }

  const calculation = calculateCouponDiscount(tournament.entryFee, appliedCoupon);
  if (couponCode && !calculation.isValid) {
    res.status(400).json({ error: calculation.error || 'Invalid coupon code' });
    return;
  }

  const finalAmount = calculation.finalAmount;
  const discountAmount = calculation.discount;

  // Generate unique registration ID and slot
  const slotNumber = tournament.registeredCount + 1;
  const regIdStr = `REG-${tournament.game.toUpperCase().slice(0, 4)}-${Math.floor(10000 + Math.random() * 90000)}`;
  const regDbId = 'reg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);

  // If finalAmount > 0, record payment
  const paymentId = 'pay_' + Date.now();
  const paymentRecord: Payment = {
    id: paymentId,
    registrationId: regIdStr,
    userId: user.id,
    amount: finalAmount,
    currency: 'INR',
    status: finalAmount === 0 ? 'free_coupon' : 'completed',
    gateway: finalAmount === 0 ? 'coupon_full' : 'simulated_razorpay',
    paymentSignature: 'sig_' + Math.random().toString(36).substring(2, 12),
    createdAt: new Date().toISOString(),
  };
  raw.payments.push(paymentRecord);

  // Create registration record
  const registration: TournamentRegistration = {
    id: regDbId,
    tournamentId: tournament.id,
    userId: user.id,
    gameUid: effectiveGameUid,
    inGameUsername: effectiveUsername,
    entryFeeOriginal: tournament.entryFee,
    discountAmount,
    finalAmountPaid: finalAmount,
    couponCode: appliedCoupon ? appliedCoupon.code : undefined,
    paymentId,
    paymentStatus: finalAmount === 0 ? 'free_coupon' : 'completed',
    registrationId: regIdStr,
    slotNumber,
    createdAt: new Date().toISOString(),
  };

  raw.tournamentRegistrations.push(registration);

  // Increment tournament count
  tournament.registeredCount += 1;
  if (tournament.registeredCount >= tournament.maxSlots) {
    tournament.status = 'Registration Closed';
  }

  // Update coupon usage if used
  if (appliedCoupon) {
    appliedCoupon.currentUses += 1;
    raw.couponUsages.push({
      id: 'cu_' + Date.now(),
      couponId: appliedCoupon.id,
      userId: user.id,
      tournamentId: tournament.id,
      discountAmount,
      usedAt: new Date().toISOString(),
    });
  }

  // Send in-app notification
  raw.notifications.push({
    id: 'notif_' + Date.now(),
    userId: user.id,
    title: 'Joined ' + tournament.title,
    message: `Slot #${slotNumber} reserved successfully. Your Registration ID is ${regIdStr}. Room details will unlock before match.`,
    type: 'registration',
    read: false,
    createdAt: new Date().toISOString(),
  });

  db.save();

  res.json({
    success: true,
    message: 'Tournament registration completed successfully!',
    registration,
    slotNumber,
    registrationId: regIdStr,
    tournamentTitle: tournament.title,
  });
});

// 5. GET ROOM CREDENTIALS (PROTECTED & SCHEDULED)
tournamentRouter.get('/:id/room-credentials', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const user = req.user!;
  const raw = db.getRaw();

  const tournament = raw.tournaments.find(t => t.id === id);
  if (!tournament) {
    res.status(404).json({ error: 'Tournament not found' });
    return;
  }

  const isAdmin = user.role === 'admin';
  const registration = raw.tournamentRegistrations.find(
    r => r.tournamentId === id && r.userId === user.id
  );

  // If not admin and not registered: forbidden
  if (!isAdmin && !registration) {
    res.status(403).json({
      error: 'Access denied. Only registered participants can access room credentials.',
      isRegistered: false,
    });
    return;
  }

  const roomCred = raw.roomCredentials.find(rc => rc.tournamentId === id);
  if (!roomCred) {
    res.json({
      hasRoomCredentials: false,
      isReleased: false,
      message: 'Room details have not been configured by the organizer yet.',
    });
    return;
  }

  // Validate access policy using pure business rules
  const accessCheck = canAccessRoomCredentials(
    !!registration,
    roomCred.releaseTime,
    new Date().toISOString(),
    isAdmin
  );

  if (!accessCheck.canAccess) {
    res.json({
      hasRoomCredentials: true,
      isReleased: false,
      releaseTime: roomCred.releaseTime,
      matchTime: roomCred.matchTime,
      secondsRemaining: accessCheck.secondsRemaining,
      reason: accessCheck.reason,
      slotNumber: registration?.slotNumber,
    });
    return;
  }

  // Access GRANTED
  res.json({
    hasRoomCredentials: true,
    isReleased: true,
    roomId: roomCred.roomId,
    roomPassword: roomCred.roomPassword,
    releaseTime: roomCred.releaseTime,
    matchTime: roomCred.matchTime,
    releaseNotes: roomCred.releaseNotes || 'Join slot according to your registered slot number.',
    slotNumber: registration?.slotNumber,
    inGameUsername: registration?.inGameUsername,
  });
});

// 6. GET RESULTS
tournamentRouter.get('/:id/results', (req: Request, res: Response) => {
  const { id } = req.params;
  const raw = db.getRaw();

  const result = raw.tournamentResults.find(r => r.tournamentId === id && r.isPublished);
  if (!result) {
    res.status(404).json({ error: 'Official tournament results have not been published yet.' });
    return;
  }

  res.json({ result });
});
