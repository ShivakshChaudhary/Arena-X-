import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getStoredToken, setStoredToken, clearStoredToken } from '../api';
import type { User, UserProfile, GameProfile, Wallet } from '../types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  gameProfiles: GameProfile[];
  wallet: Wallet | null;
  unreadNotificationsCount: number;
  isLoading: boolean;
  isLoggedIn: boolean;
  isAdmin: boolean;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  quickDemoLogin: (role: 'player' | 'admin') => Promise<void>;
  // Auth Modal State
  authModalOpen: boolean;
  authModalMode: 'login' | 'register' | 'otp' | 'forgot_password' | 'game_profile';
  pendingEmail: string;
  previewOtp: string | null;
  openAuthModal: (mode?: 'login' | 'register' | 'forgot_password') => void;
  closeAuthModal: () => void;
  setPendingOtpVerification: (email: string, previewOtp?: string) => void;
  setGameProfileModal: (open: boolean) => void;
  gameProfileModalOpen: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [gameProfiles, setGameProfiles] = useState<GameProfile[]>([]);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [unreadNotificationsCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modal controls
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'otp' | 'forgot_password' | 'game_profile'>('login');
  const [pendingEmail, setPendingEmail] = useState('');
  const [previewOtp, setPreviewOtp] = useState<string | null>(null);
  const [gameProfileModalOpen, setGameProfileModal] = useState(false);

  const refreshMe = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setProfile(null);
      setGameProfiles([]);
      setWallet(null);
      setIsLoading(false);
      return;
    }

    try {
      const data = await api.getMe();
      setUser(data.user);
      setProfile(data.profile);
      setGameProfiles(data.gameProfiles || []);
      setWallet(data.wallet);
      setUnreadCount(data.unreadNotificationsCount || 0);
    } catch (err) {
      console.warn('Session verification failed, logging out:', err);
      clearStoredToken();
      setUser(null);
      setProfile(null);
      setGameProfiles([]);
      setWallet(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (email: string, pass: string) => {
    const res = await api.login({ email, password: pass });
    setStoredToken(res.token);
    setUser(res.user);
    setProfile(res.profile);
    setGameProfiles(res.gameProfiles || []);
    if (res.wallet) setWallet(res.wallet);
    setAuthModalOpen(false);
    await refreshMe();
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch {
      // Ignore network errors on logout
    }
    clearStoredToken();
    setUser(null);
    setProfile(null);
    setGameProfiles([]);
    setWallet(null);
  };

  const quickDemoLogin = async (role: 'player' | 'admin') => {
    if (role === 'admin') {
      await login('admin@arenax.gg', 'admin123');
    } else {
      await login('player@arenax.gg', 'player123');
    }
  };

  const openAuthModal = (mode: 'login' | 'register' | 'forgot_password' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setAuthModalOpen(false);
  };

  const setPendingOtpVerification = (email: string, codePreview?: string) => {
    setPendingEmail(email);
    setPreviewOtp(codePreview || null);
    setAuthModalMode('otp');
    setAuthModalOpen(true);
  };

  const value: AuthContextType = {
    user,
    profile,
    gameProfiles,
    wallet,
    unreadNotificationsCount,
    isLoading,
    isLoggedIn: !!user,
    isAdmin: user?.role === 'admin',
    login,
    logout,
    refreshMe,
    quickDemoLogin,
    authModalOpen,
    authModalMode,
    pendingEmail,
    previewOtp,
    openAuthModal,
    closeAuthModal,
    setPendingOtpVerification,
    setGameProfileModal,
    gameProfileModalOpen,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
