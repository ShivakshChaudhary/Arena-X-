import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { GameProfileModal } from './components/GameProfileModal';
import { TournamentDetailsModal } from './components/TournamentDetailsModal';
import { CheckoutModal } from './components/CheckoutModal';
import { RoomCredentialsModal } from './components/RoomCredentialsModal';
import { TournamentsPage } from './pages/TournamentsPage';
import { MyTournamentsPage } from './pages/MyTournamentsPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';
import { api } from './api';
import type { Tournament, Notification, TournamentRegistration } from './types';
import { Trophy, Crosshair, Flame, Shield, ArrowUpRight } from 'lucide-react';

const MainApp: React.FC = () => {
  const { user, isLoggedIn, isAdmin, openAuthModal } = useAuth();

  const [activePage, setActivePage] = useState<'tournaments' | 'my-tournaments' | 'profile' | 'admin'>('tournaments');
  const [dashboardTab, setDashboardTab] = useState<'overview' | 'profile'>('overview');

  // Selected tournament for modals
  const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(null);
  const [checkoutTournament, setCheckoutTournament] = useState<Tournament | null>(null);
  const [roomTournament, setRoomTournament] = useState<Tournament | null>(null);

  // User's registered tournaments set
  const [registeredIds, setRegisteredIds] = useState<Set<string>>(new Set());
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const fetchUserRegistrations = async () => {
    if (!isLoggedIn) {
      setRegisteredIds(new Set());
      return;
    }
    try {
      const res = await api.getMyRegistrations();
      const ids = new Set<string>();
      for (const item of res.all || []) {
        if (item.tournament?.id) {
          ids.add(item.tournament.id);
        }
      }
      setRegisteredIds(ids);
    } catch {
      // Ignored
    }
  };

  const fetchNotifications = async () => {
    if (!isLoggedIn) {
      setNotifications([]);
      return;
    }
    try {
      const res = await api.getNotifications();
      setNotifications(res.notifications || []);
    } catch {
      // Ignored
    }
  };

  useEffect(() => {
    fetchUserRegistrations();
    fetchNotifications();
  }, [isLoggedIn, activePage]);

  // Handle joining tournament: check auth first
  const handleJoinTournament = (tournament: Tournament) => {
    if (!isLoggedIn) {
      openAuthModal('login');
      return;
    }
    setCheckoutTournament(tournament);
  };

  const handleRegistrationSuccess = (reg: TournamentRegistration) => {
    setRegisteredIds(prev => new Set([...prev, reg.tournamentId]));
    fetchNotifications();
  };

  const handleMarkNotifRead = async (id: string) => {
    try {
      await api.markNotificationRead(id);
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, read: true } : n))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllNotifsRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col font-sans selection:bg-[#f28b4b] selection:text-black">
      {/* Sticky Navigation */}
      <Navbar
        activePage={activePage}
        setActivePage={setActivePage}
        dashboardTab={dashboardTab}
        setDashboardTab={setDashboardTab}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotifRead}
        onMarkAllNotificationsRead={handleMarkAllNotifsRead}
      />

      {/* Main Page Content */}
      <main className="flex-1">
        {activePage === 'tournaments' && (
          <TournamentsPage
            onSelectTournament={t => setSelectedTournament(t)}
            onJoinTournament={handleJoinTournament}
            onViewRoom={t => setRoomTournament(t)}
            registeredTournamentIds={registeredIds}
            activeTab={dashboardTab}
            setActiveTab={setDashboardTab}
          />
        )}

        {activePage === 'my-tournaments' && (
          <MyTournamentsPage
            onSelectTournament={t => setSelectedTournament(t)}
            onViewRoom={t => setRoomTournament(t)}
            onBrowseTournaments={() => {
              setActivePage('tournaments');
              setDashboardTab('overview');
            }}
          />
        )}

        {activePage === 'profile' && <ProfilePage />}

        {activePage === 'admin' && <AdminPage />}
      </main>

      {/* Global Modals */}
      <AuthModal />
      <GameProfileModal />

      {selectedTournament && (
        <TournamentDetailsModal
          tournament={selectedTournament}
          onClose={() => setSelectedTournament(null)}
          onJoin={handleJoinTournament}
          onViewRoom={t => {
            setSelectedTournament(null);
            setRoomTournament(t);
          }}
        />
      )}

      {checkoutTournament && (
        <CheckoutModal
          tournament={checkoutTournament}
          onClose={() => setCheckoutTournament(null)}
          onSuccess={handleRegistrationSuccess}
          onViewRoom={t => {
            setCheckoutTournament(null);
            setRoomTournament(t);
          }}
        />
      )}

      {roomTournament && (
        <RoomCredentialsModal
          tournament={roomTournament}
          onClose={() => setRoomTournament(null)}
        />
      )}

      {/* Footer per design reference (Copyright + Home link, subtle top border) */}
      <footer className="bg-[#050505] border-t border-white/10 py-8 px-5 sm:px-8 text-xs text-[#858a94]">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 rounded bg-[#111111] border border-[#f28b4b]/40 flex items-center justify-center text-[10px] font-black text-[#f28b4b]">
              AX
            </div>
            <span>© 2026 ArenaX. All rights reserved.</span>
          </div>

          <div className="flex items-center gap-6 text-[#b2b6bd]">
            <button
              onClick={() => {
                setActivePage('tournaments');
                setDashboardTab('overview');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-white transition-colors"
            >
              Home
            </button>
            <button
              onClick={() => {
                if (isLoggedIn) setActivePage('my-tournaments');
                else openAuthModal('login');
              }}
              className="hover:text-white transition-colors"
            >
              My Tournaments
            </button>
            {isLoggedIn && isAdmin && (
              <button
                onClick={() => setActivePage('admin')}
                className="hover:text-[#f28b4b] transition-colors"
              >
                Admin
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
