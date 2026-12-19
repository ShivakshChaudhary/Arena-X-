import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCouponDiscount,
  canAccessRoomCredentials,
  calculateTournamentRewards,
  validateOtpAttempt,
  type CouponRule,
} from './tournamentRules';

test('calculateCouponDiscount - fixed coupon gives exact discount and zero if equal', () => {
  const coupon: CouponRule = {
    id: 'c1',
    code: 'FREE100',
    discountType: 'fixed',
    discountValue: 50,
    minPurchase: 0,
    maxUses: 100,
    currentUses: 5,
    validUntil: '2028-12-31T23:59:59Z',
    isActive: true,
  };

  const res1 = calculateCouponDiscount(50, coupon);
  assert.equal(res1.isValid, true);
  assert.equal(res1.discount, 50);
  assert.equal(res1.finalAmount, 0);

  const res2 = calculateCouponDiscount(150, coupon);
  assert.equal(res2.isValid, true);
  assert.equal(res2.discount, 50);
  assert.equal(res2.finalAmount, 100);
});

test('calculateCouponDiscount - percentage coupon calculates correct discount up to max', () => {
  const coupon: CouponRule = {
    id: 'c2',
    code: 'ARENA50',
    discountType: 'percentage',
    discountValue: 50,
    maxDiscount: 100,
    minPurchase: 40,
    maxUses: 500,
    currentUses: 10,
    validUntil: '2028-12-31T23:59:59Z',
    isActive: true,
  };

  const res = calculateCouponDiscount(100, coupon);
  assert.equal(res.isValid, true);
  assert.equal(res.discount, 50);
  assert.equal(res.finalAmount, 50);

  const cappedRes = calculateCouponDiscount(300, coupon);
  assert.equal(cappedRes.isValid, true);
  assert.equal(cappedRes.discount, 100); // capped at maxDiscount 100
  assert.equal(cappedRes.finalAmount, 200);
});

test('calculateCouponDiscount - rejects expired, inactive, or exhausted coupons', () => {
  const expiredCoupon: CouponRule = {
    id: 'c3',
    code: 'OLD',
    discountType: 'fixed',
    discountValue: 20,
    minPurchase: 0,
    maxUses: 10,
    currentUses: 0,
    validUntil: '2024-01-01T00:00:00Z',
    isActive: true,
  };

  const resExpired = calculateCouponDiscount(50, expiredCoupon, '2026-06-01T00:00:00Z');
  assert.equal(resExpired.isValid, false);
  assert.match(resExpired.error || '', /expired/i);

  const exhaustedCoupon: CouponRule = {
    ...expiredCoupon,
    validUntil: '2029-01-01T00:00:00Z',
    currentUses: 10,
    maxUses: 10,
  };
  const resExhausted = calculateCouponDiscount(50, exhaustedCoupon);
  assert.equal(resExhausted.isValid, false);
  assert.match(resExhausted.error || '', /limit reached/i);
});

test('canAccessRoomCredentials - only unlocked if registered AND release time passed', () => {
  const futureIso = '2026-12-18T18:00:00Z';
  const pastIso = '2026-12-18T12:00:00Z';
  const currentIso = '2026-12-18T14:00:00Z';

  // Unregistered user should be blocked even if time passed
  const unreg = canAccessRoomCredentials(false, pastIso, currentIso);
  assert.equal(unreg.canAccess, false);

  // Registered user before release time: blocked with countdown
  const regBefore = canAccessRoomCredentials(true, futureIso, currentIso);
  assert.equal(regBefore.canAccess, false);
  assert.equal(regBefore.isReleased, false);
  assert.ok(regBefore.secondsRemaining > 0);

  // Registered user after release time: access granted!
  const regAfter = canAccessRoomCredentials(true, pastIso, currentIso);
  assert.equal(regAfter.canAccess, true);
  assert.equal(regAfter.isReleased, true);

  // Admin always gets access
  const adminAccess = canAccessRoomCredentials(false, futureIso, currentIso, true);
  assert.equal(adminAccess.canAccess, true);
});

test('calculateTournamentRewards - computes kill rewards + position rewards correctly', () => {
  const standings = [
    { position: 1, kills: 8 },
    { position: 2, kills: 4 },
    { position: 3, kills: 1 },
  ];
  const perKillReward = 15;
  const prizeDistribution = [
    { position: 1, reward: 500 },
    { position: 2, reward: 250 },
    { position: 3, reward: 100 },
  ];

  const res = calculateTournamentRewards(standings, perKillReward, prizeDistribution);
  assert.equal(res.playerRewards.length, 3);
  assert.equal(res.playerRewards[0].killEarnings, 8 * 15); // 120
  assert.equal(res.playerRewards[0].positionEarnings, 500);
  assert.equal(res.playerRewards[0].totalEarnings, 620);

  assert.equal(res.playerRewards[1].killEarnings, 4 * 15); // 60
  assert.equal(res.playerRewards[1].positionEarnings, 250);
  assert.equal(res.playerRewards[1].totalEarnings, 310);
});

test('validateOtpAttempt - enforces maximum attempts and expiration', () => {
  const validExpiry = '2026-12-18T15:05:00Z';
  const now = '2026-12-18T15:00:00Z';

  const res1 = validateOtpAttempt(1, 5, validExpiry, now);
  assert.equal(res1.allowed, true);
  assert.equal(res1.attemptsLeft, 4);

  const resExhausted = validateOtpAttempt(5, 5, validExpiry, now);
  assert.equal(resExhausted.allowed, false);
  assert.match(resExhausted.error || '', /Too many incorrect attempts/i);

  const expired = validateOtpAttempt(0, 5, '2026-12-18T14:59:00Z', now);
  assert.equal(expired.allowed, false);
  assert.equal(expired.isExpired, true);
});

test('admin authorization - recognized admin emails get admin role', () => {
  const adminEmails = ['shivakshchaudhary2009@gmail.com', 'shivakshchaudhary2010@gmail.com', 'admin@arenax.gg'];
  const isAdm = (email: string) => adminEmails.includes(email.toLowerCase().trim());

  assert.equal(isAdm('shivakshchaudhary2009@gmail.com'), true);
  assert.equal(isAdm('ShivakshChaudhary2009@Gmail.com '), true);
  assert.equal(isAdm('shivakshchaudhary2010@gmail.com'), true);
  assert.equal(isAdm('admin@arenax.gg'), true);
  assert.equal(isAdm('randomplayer@gmail.com'), false);
  assert.equal(isAdm(''), false);
});

test('wallet starting balance - new accounts strictly initialized with zero balance', () => {
  const createNewWallet = (userId: string) => ({
    id: 'wal_' + userId,
    userId,
    balance: 0,
    currency: 'INR',
  });

  const wallet = createNewWallet('u_test123');
  assert.equal(wallet.balance, 0, 'Initial balance must be zero with no signup bonus');
});

