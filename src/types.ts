export interface User {
  id: string;
  email: string;
  phone: string;
  role: 'user' | 'admin';
  isVerified: boolean;
  createdAt?: string;
}

export interface UserProfile {
  userId: string;
  username: string;
  avatar?: string;
  bio?: string;
  totalEarnings: number;
  matchesPlayed: number;
  matchesWon: number;
}

export interface GameProfile {
  id: string;
  userId: string;
  game: 'BGMI' | 'FreeFire';
  gameUid: string;
  inGameUsername: string;
  rank?: string;
  updatedAt?: string;
}

export interface PrizeBreakdown {
  position: number;
  reward: number;
  percentage?: number;
}

export interface Tournament {
  id: string;
  title: string;
  game: 'BGMI' | 'FreeFire';
  organizer: string;
  entryFee: number;
  prizePool: number;
  firstPrize: number;
  perKillReward: number;
  matchType: 'Solo' | 'Duo' | 'Squad';
  map: string;
  minSlots: number;
  maxSlots: number;
  registeredCount: number;
  registrationDeadline: string;
  matchDateTime: string;
  status: 'Upcoming' | 'Registration Open' | 'Registration Closed' | 'Starting Soon' | 'Live' | 'Completed' | 'Cancelled';
  bannerImage: string;
  rules: string[];
  description: string;
  prizeDistribution: PrizeBreakdown[];
  createdAt: string;
}

export interface TournamentRegistration {
  id: string;
  tournamentId: string;
  userId: string;
  gameUid: string;
  inGameUsername: string;
  entryFeeOriginal: number;
  discountAmount: number;
  finalAmountPaid: number;
  couponCode?: string;
  paymentId: string;
  paymentStatus: 'completed' | 'free_coupon';
  registrationId: string;
  slotNumber: number;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'fixed' | 'percentage';
  discountValue: number;
  maxDiscount?: number;
  minPurchase: number;
  maxUses: number;
  currentUses: number;
  validFrom: string;
  validUntil: string;
  isActive: boolean;
  createdBy?: string;
}

export interface RoomCredentialResponse {
  hasRoomCredentials: boolean;
  isReleased: boolean;
  roomId?: string;
  roomPassword?: string;
  releaseTime?: string;
  matchTime?: string;
  releaseNotes?: string;
  secondsRemaining?: number;
  reason?: string;
  slotNumber?: number;
  inGameUsername?: string;
}

export interface ResultStanding {
  position: number;
  playerName: string;
  gameUid: string;
  kills: number;
  killReward: number;
  positionReward: number;
  totalReward: number;
}

export interface TournamentResult {
  id: string;
  tournamentId: string;
  winnerName: string;
  winnerUid: string;
  standings: ResultStanding[];
  isApproved: boolean;
  isPublished: boolean;
  publishedAt?: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'room_credential' | 'registration' | 'result' | 'system';
  read: boolean;
  createdAt: string;
}

export interface Wallet {
  id: string;
  userId: string;
  balance: number;
  currency: 'INR';
  updatedAt: string;
}
