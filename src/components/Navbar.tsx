import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Bell,
  Wallet as WalletIcon,
  User as UserIcon,
  LogOut,
  Shield,
  ChevronDown,
  Sparkles,
  Menu,
  X,
  Gamepad2,
} from 'lucide-react';
import type { Notification } from '../types';

interface NavbarProps {
  activePage: 'tournaments' | 'my-tournaments' | 'profile' | 'admin';
  setActivePage: (page: 'tournaments' | 'my-tournaments' | 'profile' | 'admin') => void;
  dashboardTab?: 'overview' | 'profile';
  setDashboardTab?: (tab: 'overview' | 'profile') => void;
  notifications: Notification[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activePage,
  setActivePage,
  dashboardTab = 'overview',
  setDashboardTab,
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
}) => {
  const {
    user,
    profile,
    wallet,
    isLoggedIn,
    isAdmin,
    logout,
    openAuthModal,
    quickDemoLogin,
    setGameProfileModal,
    gameProfiles,
  } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className="sticky top-0 z-40 bg-[#050505]/90 backdrop-blur-md border-b border-white/10">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left: ArenaX Monogram & Wordmark */}
          <div className="flex items-center gap-8">
            <button
              onClick={() => {
                setActivePage('tournaments');
                if (setDashboardTab) setDashboardTab('overview');
              }}
              className="flex items-center gap-3 text-left group cursor-pointer focus:outline-none"
              aria-label="ArenaX Home"
            >
              {/* Monogram */}
              <div className="w-8 h-8 rounded bg-[#111111] border border-[#f28b4b]/40 flex items-center justify-center shadow-[0_0_12px_rgba(242,139,75,0.2)]">
                <span className="text-[#f28b4b] font-black text-sm tracking-tighter">AX</span>
              </div>

              {/* Wordmark */}
              <div className="flex items-center tracking-tight">
                <span className="text-white font-extrabold text-lg tracking-tight">Arena</span>
                <span className="text-[#f28b4b] font-extrabold text-lg tracking-tight">X</span>
              </div>
            </button>

            {/* Navigation Tabs (Overview & Edit profile as specified in design doc) */}
            <nav className="hidden md:flex items-center gap-6 h-16">
              <button
                onClick={() => {
                  setActivePage('tournaments');
                  if (setDashboardTab) setDashboardTab('overview');
                }}
                aria-pressed={activePage === 'tournaments' && dashboardTab === 'overview'}
                className={`relative h-16 flex items-center text-xs font-semibold tracking-wide transition-colors ${
                  activePage === 'tournaments' && dashboardTab === 'overview'
                    ? 'text-white'
                    : 'text-[#b2b6bd] hover:text-white'
                }`}
              >
                <span>Overview</span>
                {activePage === 'tournaments' && dashboardTab === 'overview' && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#f28b4b]" />
                )}
              </button>

              <button
                onClick={() => {
                  if (!isLoggedIn) {
                    openAuthModal('login');
                  } else {
                    setActivePage('tournaments');
                    if (setDashboardTab) setDashboardTab('profile');
                  }
                }}
                aria-pressed={activePage === 'tournaments' && dashboardTab === 'profile'}
                className={`relative h-16 flex items-center text-xs font-semibold tracking-wide transition-colors ${
                  activePage === 'tournaments' && dashboardTab === 'profile'
                    ? 'text-white'
                    : 'text-[#b2b6bd] hover:text-white'
                }`}
              >
                <span>Edit profile</span>
                {activePage === 'tournaments' && dashboardTab === 'profile' && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#f28b4b]" />
                )}
              </button>

              <button
                onClick={() => {
                  if (!isLoggedIn) {
                    openAuthModal('login');
                  } else {
                    setActivePage('my-tournaments');
                  }
                }}
                aria-pressed={activePage === 'my-tournaments'}
                className={`relative h-16 flex items-center text-xs font-semibold tracking-wide transition-colors ${
                  activePage === 'my-tournaments'
                    ? 'text-white'
                    : 'text-[#b2b6bd] hover:text-white'
                }`}
              >
                <span>My Tournaments</span>
                {activePage === 'my-tournaments' && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#f28b4b]" />
                )}
              </button>

              {/* Admin suite - Only rendered for authenticated administrators */}
              {isLoggedIn && isAdmin && (
                <button
                  onClick={() => setActivePage('admin')}
                  aria-pressed={activePage === 'admin'}
                  className={`relative h-16 flex items-center gap-1.5 text-xs font-semibold tracking-wide transition-colors ${
                    activePage === 'admin'
                      ? 'text-[#f28b4b]'
                      : 'text-[#858a94] hover:text-[#b2b6bd]'
                  }`}
                >
                  <Shield size={13} className={activePage === 'admin' ? 'text-[#f28b4b]' : 'text-[#858a94]'} />
                  <span>Admin</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#f28b4b]" />
                  {activePage === 'admin' && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#f28b4b]" />
                  )}
                </button>
              )}
            </nav>
          </div>

          {/* Right: Actions, Wallet, Notifications, Profile */}
          <div className="flex items-center gap-3">
            {isLoggedIn ? (
              <>
                {/* Game UIDs Quick Badge */}
                <button
                  onClick={() => setGameProfileModal(true)}
                  className="hidden lg:flex items-center gap-2 px-2.5 py-1.5 rounded bg-[#111111] border border-white/10 hover:border-white/20 text-xs text-[#b2b6bd] transition-colors"
                  title="Configure BGMI & Free Fire Game UIDs"
                >
                  <Gamepad2 size={13} className="text-[#f28b4b]" />
                  <span className="text-[11px] font-medium">Game UIDs</span>
                  <div className="flex items-center gap-1">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        gameProfiles.some(g => g.game === 'BGMI') ? 'bg-[#c2d58a]' : 'bg-[#222222]'
                      }`}
                      title="BGMI Profile linked"
                    />
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        gameProfiles.some(g => g.game === 'FreeFire') ? 'bg-[#ffb178]' : 'bg-[#222222]'
                      }`}
                      title="Free Fire Profile linked"
                    />
                  </div>
                </button>

                {/* Wallet Balance Tile */}
                <div
                  onClick={() => {
                    setActivePage('tournaments');
                    if (setDashboardTab) setDashboardTab('profile');
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 bg-[#111111] border border-white/10 rounded text-xs cursor-pointer hover:border-[#f28b4b]/40 transition-colors"
                  title="Your ArenaX Balance"
                >
                  <WalletIcon size={13} className="text-[#f28b4b]" />
                  <span className="text-[#858a94] text-[11px]">Wallet:</span>
                  <span className="font-mono-numbers text-white font-bold text-xs">
                    ₹{wallet ? wallet.balance : 0}
                  </span>
                </div>

                {/* Notification Bell */}
                <div className="relative">
                  <button
                    onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                    className="relative p-2 text-[#b2b6bd] hover:text-white rounded hover:bg-[#111111] transition-colors"
                    aria-label="View notifications"
                  >
                    <Bell size={16} />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-[#f28b4b] text-black text-[9px] font-bold flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {/* Dropdown */}
                  {notifDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-80 bg-[#111111] border border-white/10 rounded-lg shadow-2xl py-2 z-50">
                      <div className="flex items-center justify-between px-4 py-2 border-b border-white/10">
                        <span className="eyebrow-10 text-[#858a94]">NOTIFICATIONS</span>
                        {unreadCount > 0 && (
                          <button
                            onClick={onMarkAllNotificationsRead}
                            className="text-[11px] text-[#f28b4b] hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-white/5">
                        {notifications.length === 0 ? (
                          <div className="p-4 text-center text-xs text-[#858a94]">No notifications yet</div>
                        ) : (
                          notifications.slice(0, 6).map(notif => (
                            <div
                              key={notif.id}
                              onClick={() => onMarkNotificationRead(notif.id)}
                              className={`p-3 text-xs transition-colors cursor-pointer hover:bg-[#181818] ${
                                !notif.read ? 'bg-[#181410]' : ''
                              }`}
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className={`font-semibold ${!notif.read ? 'text-[#f28b4b]' : 'text-white'}`}>
                                  {notif.title}
                                </span>
                                <span className="text-[10px] text-[#858a94]">
                                  {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                              <p className="text-[#b2b6bd] line-clamp-2 leading-relaxed text-[11px]">{notif.message}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* User Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded hover:bg-[#111111] border border-transparent hover:border-white/10 transition-colors"
                  >
                    <div className="w-6 h-6 rounded bg-[#181818] border border-white/15 text-[#f28b4b] font-bold text-xs flex items-center justify-center">
                      {(profile?.username || user?.email || 'P')[0].toUpperCase()}
                    </div>
                    <span className="text-xs font-semibold text-white max-w-[100px] truncate hidden sm:inline">
                      {profile?.username || user?.email.split('@')[0]}
                    </span>
                    <ChevronDown size={13} className="text-[#858a94]" />
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-[#111111] border border-white/10 rounded-lg shadow-2xl py-1 z-50">
                      <div className="px-3.5 py-2 border-b border-white/10">
                        <div className="text-xs font-semibold text-white truncate">{profile?.username}</div>
                        <div className="text-[10px] text-[#858a94] truncate">{user?.email}</div>
                      </div>
                      <button
                        onClick={() => {
                          setActivePage('tournaments');
                          if (setDashboardTab) setDashboardTab('profile');
                          setUserDropdownOpen(false);
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs text-[#b2b6bd] hover:text-white hover:bg-[#181818] flex items-center gap-2"
                      >
                        <UserIcon size={13} />
                        Edit Profile
                      </button>
                      <button
                        onClick={() => {
                          setGameProfileModal(true);
                          setUserDropdownOpen(false);
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs text-[#b2b6bd] hover:text-white hover:bg-[#181818] flex items-center gap-2"
                      >
                        <Gamepad2 size={13} />
                        Game UIDs
                      </button>
                      {isAdmin && (
                        <button
                          onClick={() => {
                            setActivePage('admin');
                            setUserDropdownOpen(false);
                          }}
                          className="w-full text-left px-3.5 py-2 text-xs text-[#f28b4b] hover:bg-[#181818] flex items-center gap-2"
                        >
                          <Shield size={13} />
                          Admin Console
                        </button>
                      )}
                      <div className="border-t border-white/10 my-1" />
                      <button
                        onClick={() => {
                          logout();
                          setUserDropdownOpen(false);
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs text-[#ff7b72] hover:bg-[#181818] flex items-center gap-2"
                      >
                        <LogOut size={13} />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Logged out state */
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openAuthModal('login')}
                  className="px-3.5 py-1.5 rounded text-xs font-semibold text-[#b2b6bd] hover:text-white transition-colors"
                >
                  Sign In
                </button>
                <button
                  onClick={() => openAuthModal('register')}
                  className="px-3.5 py-1.5 rounded text-xs font-semibold text-black bg-[#f28b4b] hover:bg-[#f59e6c] transition-colors"
                >
                  Register
                </button>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-[#b2b6bd] hover:text-white rounded"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden py-3 border-t border-white/10 bg-[#050505] space-y-1">
            <button
              onClick={() => {
                setActivePage('tournaments');
                if (setDashboardTab) setDashboardTab('overview');
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left px-3 py-2 rounded text-xs font-semibold ${
                activePage === 'tournaments' && dashboardTab === 'overview'
                  ? 'bg-[#111111] text-[#f28b4b]'
                  : 'text-[#b2b6bd]'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                if (!isLoggedIn) openAuthModal('login');
                else {
                  setActivePage('tournaments');
                  if (setDashboardTab) setDashboardTab('profile');
                }
              }}
              className={`w-full text-left px-3 py-2 rounded text-xs font-semibold ${
                activePage === 'tournaments' && dashboardTab === 'profile'
                  ? 'bg-[#111111] text-[#f28b4b]'
                  : 'text-[#b2b6bd]'
              }`}
            >
              Edit profile
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                if (!isLoggedIn) openAuthModal('login');
                else setActivePage('my-tournaments');
              }}
              className={`w-full text-left px-3 py-2 rounded text-xs font-semibold ${
                activePage === 'my-tournaments' ? 'bg-[#111111] text-white' : 'text-[#b2b6bd]'
              }`}
            >
              My Tournaments
            </button>
            {isLoggedIn && isAdmin && (
              <button
                onClick={() => {
                  setActivePage('admin');
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded text-xs font-semibold text-[#f28b4b] ${
                  activePage === 'admin' ? 'bg-[#181410]' : ''
                }`}
              >
                Admin Dashboard
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
