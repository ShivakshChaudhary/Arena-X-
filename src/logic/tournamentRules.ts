/**
 * Pure business logic rules for Arena X tournament platform
 * Decoupled for fast unit-testing and rock-solid validation
 */

export interface CouponRule {
  id: string;
  code: string;
  discountType: 'fixed' | 'percentage';
  discountValue: number;
  maxDiscount?: number;
  minPurchase: number;
  maxUses: number;
  currentUses: number;
  validUntil: string;
  isActive: boolean;
}

export interface CouponCalculationResult {
  discount: number;
  finalAmount: number;
  isValid: boolean;
  error?: string;
}

/**
 * Calculates coupon discount with full server-grade validation
 */
export function calculateCouponDiscount(
  entryFee: number,
  coupon: CouponRule | null | undefined,
  nowIso: string = new Date().toISOString()
): CouponCalculationResult {
  if (entryFee <= 0) {
    return { discount: 0, finalAmount: 0, isValid: true };
  }

  if (!coupon) {
    return { discount: 0, finalAmount: entryFee, isValid: false, error: 'Coupon code not found' };
  }

  if (!coupon.isActive) {
    return { discount: 0, finalAmount: entryFee, isValid: false, error: 'Coupon is currently inactive' };
  }

  if (new Date(coupon.validUntil).getTime() < new Date(nowIso).getTime()) {
    return { discount: 0, finalAmount: entryFee, isValid: false, error: 'Coupon has expired' };
  }

  if (coupon.currentUses >= coupon.maxUses) {
    return { discount: 0, finalAmount: entryFee, isValid: false, error: 'Coupon usage limit reached' };
  }

  if (entryFee < coupon.minPurchase) {
    return {
      discount: 0,
      finalAmount: entryFee,
      isValid: false,
      error: `Minimum entry fee of ₹${coupon.minPurchase} required for this coupon`,
    };
  }

  let discount = 0;
  if (coupon.discountType === 'fixed') {
    discount = Math.min(coupon.discountValue, entryFee);
  } else if (coupon.discountType === 'percentage') {
    const rawDiscount = (entryFee * coupon.discountValue) / 100;
    discount = coupon.maxDiscount ? Math.min(rawDiscount, coupon.maxDiscount) : rawDiscount;
    discount = Math.min(discount, entryFee);
  }

  // Round discount to nearest whole rupee for clean currency
  discount = Math.round(discount);
  const finalAmount = Math.max(0, entryFee - discount);

  return {
    discount,
    finalAmount,
    isValid: true,
  };
}

/**
 * Validates whether room credentials (Room ID & Password) can be released
 */
export function canAccessRoomCredentials(
  isRegistered: boolean,
  releaseTimeIso: string,
  currentTimeIso: string = new Date().toISOString(),
  isAdmin: boolean = false
): { canAccess: boolean; isReleased: boolean; secondsRemaining: number; reason?: string } {
  if (isAdmin) {
    return { canAccess: true, isReleased: true, secondsRemaining: 0 };
  }

  if (!isRegistered) {
    return {
      canAccess: false,
      isReleased: false,
      secondsRemaining: 0,
      reason: 'Only registered and confirmed tournament participants can view room credentials.',
    };
  }

  const releaseMs = new Date(releaseTimeIso).getTime();
  const currentMs = new Date(currentTimeIso).getTime();
  const diffSec = Math.max(0, Math.ceil((releaseMs - currentMs) / 1000));

  if (currentMs >= releaseMs) {
    return {
      canAccess: true,
      isReleased: true,
      secondsRemaining: 0,
    };
  }

  return {
    canAccess: false,
    isReleased: false,
    secondsRemaining: diffSec,
    reason: `Room details will unlock ${Math.ceil(diffSec / 60)} minutes before match start.`,
  };
}

/**
 * Calculates kill and position rewards for tournament results
 */
export interface PlayerStandingInput {
  position: number;
  kills: number;
}

export interface PlayerRewardOutput {
  position: number;
  kills: number;
  killEarnings: number;
  positionEarnings: number;
  totalEarnings: number;
}

export function calculateTournamentRewards(
  standings: PlayerStandingInput[],
  perKillReward: number,
  prizeDistribution: { position: number; reward: number }[]
): {
  totalPrizeDistributed: number;
  playerRewards: PlayerRewardOutput[];
} {
  const prizeMap = new Map<number, number>();
  for (const p of prizeDistribution) {
    prizeMap.set(p.position, p.reward);
  }

  let totalPrizeDistributed = 0;
  const playerRewards: PlayerRewardOutput[] = standings.map((player) => {
    const killEarnings = Math.max(0, player.kills * perKillReward);
    const positionEarnings = prizeMap.get(player.position) || 0;
    const totalEarnings = killEarnings + positionEarnings;
    totalPrizeDistributed += totalEarnings;

    return {
      position: player.position,
      kills: player.kills,
      killEarnings,
      positionEarnings,
      totalEarnings,
    };
  });

  return {
    totalPrizeDistributed,
    playerRewards,
  };
}

/**
 * Validates OTP attempts and expiration
 */
export function validateOtpAttempt(
  currentAttempts: number,
  maxAttempts: number = 5,
  expiryIso: string,
  currentTimeIso: string = new Date().toISOString()
): { allowed: boolean; isExpired: boolean; attemptsLeft: number; error?: string } {
  const currentMs = new Date(currentTimeIso).getTime();
  const expiryMs = new Date(expiryIso).getTime();

  if (currentMs > expiryMs) {
    return {
      allowed: false,
      isExpired: true,
      attemptsLeft: 0,
      error: 'OTP has expired. Please request a new verification code.',
    };
  }

  const attemptsLeft = Math.max(0, maxAttempts - currentAttempts);
  if (attemptsLeft <= 0) {
    return {
      allowed: false,
      isExpired: false,
      attemptsLeft: 0,
      error: 'Too many incorrect attempts. Account verification locked for security. Please request a new OTP.',
    };
  }

  return {
    allowed: true,
    isExpired: false,
    attemptsLeft,
  };
}
