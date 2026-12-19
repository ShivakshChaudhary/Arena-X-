import { Router, type Response } from 'express';
import { db } from '../db';
import { requireAdmin, type AuthenticatedRequest } from '../auth';
import { calculateTournamentRewards } from '../../src/logic/tournamentRules';
import type { Tournament, Coupon, RoomCredential, TournamentResult } from '../types';

export const adminRouter = Router();

// Require admin privileges on all admin endpoints
adminRouter.use(requireAdmin);

// 1. ADMIN OVERVIEW
adminRouter.get('/overview', (req: AuthenticatedRequest, res: Response) => {
  const raw = db.getRaw();

  const totalUsers = raw.users.filter(u => u.role === 'user').length;
  const totalTournaments = raw.tournaments.length;
  const activeTournaments = raw.tournaments.filter(t => ['Registration Open', 'Starting Soon', 'Live'].includes(t.status)).length;
  const upcomingTournaments = raw.tournaments.filter(t => t.status === 'Upcoming' || t.status === 'Registration Open').length;
  const completedTournaments = raw.tournaments.filter(t => t.status === 'Completed').length;
  const totalRegistrations = raw.tournamentRegistrations.length;

  const totalRevenue = raw.tournamentRegistrations.reduce((acc, r) => acc + (r.finalAmountPaid || 0), 0);

  const recentRegistrations = raw.tournamentRegistrations
    .slice(-10)
    .reverse()
    .map(r => {
      const tourney = raw.tournaments.find(t => t.id === r.tournamentId);
      const user = raw.users.find(u => u.id === r.userId);
      return {
        ...r,
        tournamentTitle: tourney?.title || 'Unknown',
        game: tourney?.game,
        userEmail: user?.email,
      };
    });

  res.json({
    stats: {
      totalUsers,
      totalTournaments,
      activeTournaments,
      upcomingTournaments,
      completedTournaments,
      totalRegistrations,
      totalRevenue,
    },
    recentRegistrations,
  });
});

// 2. TOURNAMENT MANAGEMENT
adminRouter.get('/tournaments', (req: AuthenticatedRequest, res: Response) => {
  const raw = db.getRaw();
  res.json({ tournaments: raw.tournaments });
});

adminRouter.post('/tournaments', (req: AuthenticatedRequest, res: Response) => {
  const {
    title,
    game,
    organizer,
    entryFee,
    prizePool,
    firstPrize,
    perKillReward,
    matchType,
    map,
    minSlots,
    maxSlots,
    registrationDeadline,
    matchDateTime,
    bannerImage,
    rules,
    description,
    prizeDistribution,
  } = req.body;

  if (!title || !game || !map || !matchDateTime) {
    res.status(400).json({ error: 'Title, game, map, and match time are required.' });
    return;
  }

  const raw = db.getRaw();
  const id = 'tourn_' + Date.now();

  const newTourn: Tournament = {
    id,
    title: title.trim(),
    game: game === 'Free Fire' ? 'FreeFire' : game,
    organizer: organizer ? organizer.trim() : 'Arena X Esports',
    entryFee: Number(entryFee) || 0,
    prizePool: Number(prizePool) || 1000,
    firstPrize: Number(firstPrize) || (Number(prizePool) * 0.5),
    perKillReward: Number(perKillReward) || 10,
    matchType: matchType || 'Squad',
    map: map.trim(),
    minSlots: Number(minSlots) || 10,
    maxSlots: Number(maxSlots) || 100,
    registeredCount: 0,
    registrationDeadline: registrationDeadline || new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    matchDateTime: matchDateTime || new Date(Date.now() + 28 * 3600 * 1000).toISOString(),
    status: 'Registration Open',
    bannerImage: bannerImage || (game === 'BGMI'
      ? 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80'
      : 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&q=80'),
    rules: Array.isArray(rules) && rules.length > 0 ? rules : [
      'Mobile phones only. Emulators strictly forbidden.',
      'Room ID and Password are sent 20 minutes prior to kickoff.',
      'Teaming or unverified third-party tools trigger automatic ban.'
    ],
    description: description || `Competitive ${game} ${matchType} esports championship on ${map}.`,
    prizeDistribution: Array.isArray(prizeDistribution) && prizeDistribution.length > 0 ? prizeDistribution : [
      { position: 1, reward: Math.round(Number(prizePool) * 0.5), percentage: 50 },
      { position: 2, reward: Math.round(Number(prizePool) * 0.3), percentage: 30 },
      { position: 3, reward: Math.round(Number(prizePool) * 0.2), percentage: 20 },
    ],
    createdAt: new Date().toISOString(),
  };

  raw.tournaments.unshift(newTourn);
  db.save();

  res.json({ success: true, tournament: newTourn });
});

adminRouter.put('/tournaments/:id', (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const raw = db.getRaw();
  const tourn = raw.tournaments.find(t => t.id === id);

  if (!tourn) {
    res.status(404).json({ error: 'Tournament not found' });
    return;
  }

  const allowedUpdates = [
    'title', 'game', 'organizer', 'entryFee', 'prizePool', 'firstPrize',
    'perKillReward', 'matchType', 'map', 'minSlots', 'maxSlots',
    'registrationDeadline', 'matchDateTime', 'status', 'bannerImage',
    'rules', 'description', 'prizeDistribution'
  ];

  for (const field of allowedUpdates) {
    if (req.body[field] !== undefined) {
      (tourn as any)[field] = req.body[field];
    }
  }

  db.save();
  res.json({ success: true, tournament: tourn });
});

adminRouter.delete('/tournaments/:id', (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const raw = db.getRaw();

  const index = raw.tournaments.findIndex(t => t.id === id);
  if (index === -1) {
    res.status(404).json({ error: 'Tournament not found' });
    return;
  }

  // Cancel or remove
  raw.tournaments[index].status = 'Cancelled';
  db.save();

  res.json({ success: true, message: 'Tournament status updated to Cancelled' });
});

// 3. PARTICIPANTS MANAGEMENT
adminRouter.get('/tournaments/:id/participants', (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const raw = db.getRaw();

  const participants = raw.tournamentRegistrations
    .filter(r => r.tournamentId === id)
    .map(r => {
      const user = raw.users.find(u => u.id === r.userId);
      return {
        ...r,
        userEmail: user?.email,
        userPhone: user?.phone,
      };
    });

  res.json({ participants });
});

adminRouter.delete('/tournaments/:id/participants/:regId', (req: AuthenticatedRequest, res: Response) => {
  const { id, regId } = req.params;
  const raw = db.getRaw();

  const regIndex = raw.tournamentRegistrations.findIndex(
    r => r.tournamentId === id && (r.id === regId || r.registrationId === regId)
  );

  if (regIndex === -1) {
    res.status(404).json({ error: 'Registration not found' });
    return;
  }

  const [removed] = raw.tournamentRegistrations.splice(regIndex, 1);
  const tournament = raw.tournaments.find(t => t.id === id);
  if (tournament && tournament.registeredCount > 0) {
    tournament.registeredCount -= 1;
    if (tournament.status === 'Registration Closed') {
      tournament.status = 'Registration Open';
    }
  }

  // Notify user
  raw.notifications.push({
    id: 'notif_' + Date.now(),
    userId: removed.userId,
    title: 'Registration Cancelled',
    message: `Your registration for ${tournament?.title || 'Tournament'} has been cancelled by the administrator.`,
    type: 'system',
    read: false,
    createdAt: new Date().toISOString(),
  });

  db.save();
  res.json({ success: true, message: 'Participant registration removed successfully' });
});

// 4. ROOM MANAGEMENT
adminRouter.get('/tournaments/:id/room', (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const raw = db.getRaw();

  const room = raw.roomCredentials.find(rc => rc.tournamentId === id);
  res.json({ room: room || null });
});

adminRouter.post('/tournaments/:id/room', (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { roomId, roomPassword, releaseTime, matchTime, releaseNotes, notifyUsers } = req.body;

  if (!roomId || !roomPassword) {
    res.status(400).json({ error: 'Room ID and Password are required' });
    return;
  }

  const raw = db.getRaw();
  const tournament = raw.tournaments.find(t => t.id === id);
  if (!tournament) {
    res.status(404).json({ error: 'Tournament not found' });
    return;
  }

  const existingIndex = raw.roomCredentials.findIndex(rc => rc.tournamentId === id);
  const calculatedRelease = releaseTime || new Date(Date.now() - 1000).toISOString(); // unlock immediately if not specified
  const calculatedMatch = matchTime || tournament.matchDateTime;

  const roomData: RoomCredential = {
    id: existingIndex >= 0 ? raw.roomCredentials[existingIndex].id : 'rc_' + Date.now(),
    tournamentId: id,
    roomId: String(roomId).trim(),
    roomPassword: String(roomPassword).trim(),
    releaseTime: calculatedRelease,
    matchTime: calculatedMatch,
    isReleased: true,
    releaseNotes: releaseNotes ? String(releaseNotes).trim() : 'Join on your registered slot.',
  };

  if (existingIndex >= 0) {
    raw.roomCredentials[existingIndex] = roomData;
  } else {
    raw.roomCredentials.push(roomData);
  }

  // Send notification to all registered participants if requested
  if (notifyUsers) {
    const participants = raw.tournamentRegistrations.filter(r => r.tournamentId === id);
    for (const p of participants) {
      raw.notifications.push({
        id: 'notif_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        userId: p.userId,
        title: 'Room Credentials Ready!',
        message: `Room details for ${tournament.title} are now live! Room ID: ${roomId}, Password: ${roomPassword}. Join Slot #${p.slotNumber}.`,
        type: 'room_credential',
        read: false,
        createdAt: new Date().toISOString(),
      });
    }
  }

  db.save();
  res.json({ success: true, message: 'Room credentials updated successfully', room: roomData });
});

// 5. COUPON MANAGEMENT
adminRouter.get('/coupons', (req: AuthenticatedRequest, res: Response) => {
  const raw = db.getRaw();
  res.json({ coupons: raw.coupons, usages: raw.couponUsages });
});

adminRouter.post('/coupons', (req: AuthenticatedRequest, res: Response) => {
  const { code, discountType, discountValue, maxDiscount, minPurchase, maxUses, validUntil } = req.body;

  if (!code || !discountValue) {
    res.status(400).json({ error: 'Coupon code and discount value are required' });
    return;
  }

  const raw = db.getRaw();
  const cleanCode = String(code).trim().toUpperCase();

  const existing = raw.coupons.find(c => c.code === cleanCode);
  if (existing) {
    res.status(409).json({ error: 'A coupon with this code already exists' });
    return;
  }

  const newCoupon: Coupon = {
    id: 'coup_' + Date.now(),
    code: cleanCode,
    discountType: discountType === 'percentage' ? 'percentage' : 'fixed',
    discountValue: Number(discountValue),
    maxDiscount: maxDiscount ? Number(maxDiscount) : undefined,
    minPurchase: Number(minPurchase) || 0,
    maxUses: Number(maxUses) || 500,
    currentUses: 0,
    validFrom: new Date().toISOString(),
    validUntil: validUntil || new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
    isActive: true,
    createdBy: req.user!.id,
  };

  raw.coupons.push(newCoupon);
  db.save();

  res.json({ success: true, coupon: newCoupon });
});

adminRouter.put('/coupons/:id/toggle', (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const raw = db.getRaw();

  const coupon = raw.coupons.find(c => c.id === id);
  if (!coupon) {
    res.status(404).json({ error: 'Coupon not found' });
    return;
  }

  coupon.isActive = !coupon.isActive;
  db.save();

  res.json({ success: true, isActive: coupon.isActive });
});

// 6. RESULTS & REWARDS MANAGEMENT
adminRouter.post('/tournaments/:id/results', (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { standings, isApproved, isPublished } = req.body;

  if (!Array.isArray(standings) || standings.length === 0) {
    res.status(400).json({ error: 'Valid player standings list is required' });
    return;
  }

  const raw = db.getRaw();
  const tournament = raw.tournaments.find(t => t.id === id);
  if (!tournament) {
    res.status(404).json({ error: 'Tournament not found' });
    return;
  }

  // Calculate rewards using pure business logic
  const calculated = calculateTournamentRewards(
    standings.map(s => ({ position: Number(s.position), kills: Number(s.kills) || 0 })),
    tournament.perKillReward,
    tournament.prizeDistribution
  );

  const enhancedStandings = standings.map((item, index) => {
    const calc = calculated.playerRewards[index] || {
      position: Number(item.position),
      kills: Number(item.kills) || 0,
      killEarnings: 0,
      positionEarnings: 0,
      totalEarnings: 0,
    };

    return {
      position: Number(item.position),
      playerName: String(item.playerName || 'Player ' + item.position),
      gameUid: String(item.gameUid || 'UID-' + item.position),
      kills: calc.kills,
      killReward: calc.killEarnings,
      positionReward: calc.positionEarnings,
      totalReward: calc.totalEarnings,
    };
  });

  const existingResIndex = raw.tournamentResults.findIndex(r => r.tournamentId === id);
  const winner = enhancedStandings.find(s => s.position === 1) || enhancedStandings[0];

  const resultData: TournamentResult = {
    id: existingResIndex >= 0 ? raw.tournamentResults[existingResIndex].id : 'res_' + Date.now(),
    tournamentId: id,
    winnerName: winner?.playerName || 'Winner',
    winnerUid: winner?.gameUid || '',
    standings: enhancedStandings,
    isApproved: isApproved !== undefined ? !!isApproved : true,
    isPublished: isPublished !== undefined ? !!isPublished : true,
    publishedAt: new Date().toISOString(),
  };

  if (existingResIndex >= 0) {
    raw.tournamentResults[existingResIndex] = resultData;
  } else {
    raw.tournamentResults.push(resultData);
  }

  // Mark tournament status as Completed
  tournament.status = 'Completed';

  // Credit player earnings into wallet for registered users matching UID
  for (const s of enhancedStandings) {
    if (s.totalReward > 0) {
      const reg = raw.tournamentRegistrations.find(r => r.tournamentId === id && (r.gameUid === s.gameUid || r.inGameUsername === s.playerName));
      if (reg) {
        let wallet = raw.wallets.find(w => w.userId === reg.userId);
        if (!wallet) {
          wallet = {
            id: 'wal_' + reg.userId,
            userId: reg.userId,
            balance: 0,
            currency: 'INR',
            updatedAt: new Date().toISOString(),
          };
          raw.wallets.push(wallet);
        }
        wallet.balance += s.totalReward;
        wallet.updatedAt = new Date().toISOString();

        raw.walletTransactions.push({
          id: 'tx_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
          walletId: wallet.id,
          userId: reg.userId,
          type: 'credit',
          amount: s.totalReward,
          description: `Reward: #${s.position} Place + ${s.kills} kills in ${tournament.title}`,
          referenceId: resultData.id,
          createdAt: new Date().toISOString(),
        });

        // Notify user
        raw.notifications.push({
          id: 'notif_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
          userId: reg.userId,
          title: '🏆 Tournament Prize Credited!',
          message: `Congratulations! You won ₹${s.totalReward} in ${tournament.title} (#${s.position} Place, ${s.kills} Kills). Balance updated!`,
          type: 'result',
          read: false,
          createdAt: new Date().toISOString(),
        });
      }
    }
  }

  db.save();

  res.json({
    success: true,
    message: 'Tournament results calculated and published successfully!',
    result: resultData,
  });
});
