import type {
  Tournament,
  TournamentRegistration,
  RoomCredentialResponse,
  Coupon,
  Notification,
  User,
  UserProfile,
  GameProfile,
  Wallet,
  TournamentResult,
} from './types';

const TOKEN_KEY = 'arenax_auth_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearStoredToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(endpoint, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const errorMsg = data.error || data.message || `Request failed with status ${res.status}`;
    throw new Error(errorMsg);
  }

  return data as T;
}

export const api = {
  // Auth
  register: (body: { email: string; phone: string; password: string; confirmPassword?: string }) =>
    request<{ success: boolean; message: string; email: string; previewOtp?: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  verifyOtp: (body: { email: string; otp: string }) =>
    request<{
      success: boolean;
      token: string;
      user: User;
      profile: UserProfile;
      gameProfiles: GameProfile[];
    }>('/api/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  resendOtp: (email: string) =>
    request<{ success: boolean; message: string; previewOtp?: string }>('/api/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  login: (body: { email: string; password: string }) =>
    request<{
      success: boolean;
      token: string;
      user: User;
      profile: UserProfile;
      gameProfiles: GameProfile[];
      wallet?: Wallet;
    }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  logout: () =>
    request<{ success: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  getMe: () =>
    request<{
      user: User;
      profile: UserProfile;
      gameProfiles: GameProfile[];
      wallet: Wallet;
      unreadNotificationsCount: number;
    }>('/api/auth/me'),

  forgotPassword: (email: string) =>
    request<{ success: boolean; message: string; previewOtp?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (body: { email: string; otp: string; newPassword: string }) =>
    request<{ success: boolean; message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Tournaments
  getTournaments: (params: { game?: string; status?: string; search?: string } = {}) => {
    const searchParams = new URLSearchParams();
    if (params.game) searchParams.set('game', params.game);
    if (params.status) searchParams.set('status', params.status);
    if (params.search) searchParams.set('search', params.search);
    const query = searchParams.toString();
    return request<{ tournaments: Tournament[] }>(`/api/tournaments${query ? `?${query}` : ''}`);
  },

  getTournament: (id: string) =>
    request<{
      tournament: Tournament;
      participants: { registrationId: string; inGameUsername: string; slotNumber: number; registeredAt: string }[];
      result: TournamentResult | null;
      isUserRegistered: boolean;
      userRegistration: TournamentRegistration | null;
    }>(`/api/tournaments/${id}`),

  validateCoupon: (id: string, couponCode: string) =>
    request<{
      isValid: boolean;
      code: string;
      originalFee: number;
      discountAmount: number;
      finalAmount: number;
      message: string;
    }>(`/api/tournaments/${id}/validate-coupon`, {
      method: 'POST',
      body: JSON.stringify({ couponCode }),
    }),

  registerForTournament: (id: string, body: { couponCode?: string; gameUid?: string; inGameUsername?: string; paymentMethod?: string }) =>
    request<{
      success: boolean;
      message: string;
      registration: TournamentRegistration;
      slotNumber: number;
      registrationId: string;
      tournamentTitle: string;
    }>(`/api/tournaments/${id}/register`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getRoomCredentials: (id: string) =>
    request<RoomCredentialResponse>(`/api/tournaments/${id}/room-credentials`),

  // User
  getMyRegistrations: () =>
    request<{
      all: { registration: TournamentRegistration; tournament: Tournament | null; roomStatus: any }[];
      upcoming: { registration: TournamentRegistration; tournament: Tournament | null; roomStatus: any }[];
      live: { registration: TournamentRegistration; tournament: Tournament | null; roomStatus: any }[];
      completed: { registration: TournamentRegistration; tournament: Tournament | null; roomStatus: any }[];
      cancelled: { registration: TournamentRegistration; tournament: Tournament | null; roomStatus: any }[];
    }>('/api/user/registrations'),

  getUserProfile: () =>
    request<{
      user: User;
      profile: UserProfile;
      gameProfiles: GameProfile[];
      wallet: Wallet;
      totalRegistrations: number;
    }>('/api/user/profile'),

  updateUserProfile: (body: { username?: string; phone?: string; bio?: string }) =>
    request<{
      success: boolean;
      message: string;
      profile: UserProfile;
      user: User;
    }>('/api/user/profile', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  saveGameProfile: (body: { game: 'BGMI' | 'FreeFire'; gameUid: string; inGameUsername: string; rank?: string }) =>
    request<{
      success: boolean;
      message: string;
      gameProfile: GameProfile;
      gameProfiles: GameProfile[];
    }>('/api/user/game-profiles', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  changePassword: (body: { currentPassword: string; newPassword: string; confirmPassword?: string }) =>
    request<{ success: boolean; message: string }>('/api/user/change-password', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getNotifications: () =>
    request<{ notifications: Notification[] }>('/api/user/notifications'),

  markNotificationRead: (id: string) =>
    request<{ success: boolean }>(`/api/user/notifications/${id}/read`, {
      method: 'POST',
    }),

  markAllNotificationsRead: () =>
    request<{ success: boolean; message: string }>('/api/user/notifications/read-all', {
      method: 'POST',
    }),

  // Admin
  getAdminOverview: () =>
    request<{
      stats: {
        totalUsers: number;
        totalTournaments: number;
        activeTournaments: number;
        upcomingTournaments: number;
        completedTournaments: number;
        totalRegistrations: number;
        totalRevenue: number;
      };
      recentRegistrations: any[];
    }>('/api/admin/overview'),

  getAdminTournaments: () =>
    request<{ tournaments: Tournament[] }>('/api/admin/tournaments'),

  createTournament: (body: Partial<Tournament>) =>
    request<{ success: boolean; tournament: Tournament }>('/api/admin/tournaments', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateTournament: (id: string, body: Partial<Tournament>) =>
    request<{ success: boolean; tournament: Tournament }>(`/api/admin/tournaments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  cancelTournament: (id: string) =>
    request<{ success: boolean; message: string }>(`/api/admin/tournaments/${id}`, {
      method: 'DELETE',
    }),

  getTournamentParticipants: (id: string) =>
    request<{ participants: (TournamentRegistration & { userEmail?: string; userPhone?: string })[] }>(
      `/api/admin/tournaments/${id}/participants`
    ),

  removeParticipant: (tournId: string, regId: string) =>
    request<{ success: boolean; message: string }>(`/api/admin/tournaments/${tournId}/participants/${regId}`, {
      method: 'DELETE',
    }),

  updateRoomCredentials: (tournId: string, body: { roomId: string; roomPassword: string; releaseTime?: string; matchTime?: string; releaseNotes?: string; notifyUsers?: boolean }) =>
    request<{ success: boolean; message: string; room: any }>(`/api/admin/tournaments/${tournId}/room`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getCoupons: () =>
    request<{ coupons: Coupon[]; usages: any[] }>('/api/admin/coupons'),

  createCoupon: (body: Partial<Coupon>) =>
    request<{ success: boolean; coupon: Coupon }>('/api/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  toggleCoupon: (id: string) =>
    request<{ success: boolean; isActive: boolean }>(`/api/admin/coupons/${id}/toggle`, {
      method: 'PUT',
    }),

  publishResults: (tournId: string, body: { standings: any[]; isApproved?: boolean; isPublished?: boolean }) =>
    request<{ success: boolean; message: string; result: TournamentResult }>(
      `/api/admin/tournaments/${tournId}/results`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      }
    ),
};
