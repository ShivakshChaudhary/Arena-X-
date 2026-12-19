import React, { useState, useEffect } from 'react';
import type { Tournament } from '../types';
import { TournamentCard } from '../components/TournamentCard';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import {
  Info,
  Search,
  Filter,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Gamepad2,
  Lock,
  Phone,
  Mail,
  User as UserIcon,
} from 'lucide-react';

interface TournamentsPageProps {
  onSelectTournament: (tournament: Tournament) => void;
  onJoinTournament: (tournament: Tournament) => void;
  onViewRoom: (tournament: Tournament) => void;
  registeredTournamentIds: Set<string>;
  activeTab?: 'overview' | 'profile';
  setActiveTab?: (tab: 'overview' | 'profile') => void;
}

export const TournamentsPage: React.FC<TournamentsPageProps> = ({
  onSelectTournament,
  onJoinTournament,
  onViewRoom,
  registeredTournamentIds,
  activeTab = 'overview',
  setActiveTab,
}) => {
  const { user, profile, gameProfiles, refreshMe, openAuthModal } = useAuth();

  // Internal tab state if not driven externally
  const [currentTab, setCurrentTab] = useState<'overview' | 'profile'>(activeTab);

  useEffect(() => {
    setCurrentTab(activeTab);
  }, [activeTab]);

  const setTab = (tab: 'overview' | 'profile') => {
    setCurrentTab(tab);
    if (setActiveTab) setActiveTab(tab);
  };

  // Tournaments data state
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [gameFilter, setGameFilter] = useState<'ALL' | 'BGMI' | 'FreeFire'>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 4; // As specified in design: 4 cards per page

  // Profile Form state (for Edit profile tab)
  const [formUsername, setFormUsername] = useState(profile?.username || '');
  const [formPhone, setFormPhone] = useState(user?.phone || '');
  const [formBgmiUid, setFormBgmiUid] = useState('');
  const [formBgmiIgn, setFormBgmiIgn] = useState('');
  const [formFfUid, setFormFfUid] = useState('');
  const [formFfIgn, setFormFfIgn] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) setFormUsername(profile.username);
    if (user) setFormPhone(user.phone);

    const bgmi = gameProfiles.find(g => g.game === 'BGMI');
    if (bgmi) {
      setFormBgmiUid(bgmi.gameUid);
      setFormBgmiIgn(bgmi.inGameUsername);
    }
    const ff = gameProfiles.find(g => g.game === 'FreeFire');
    if (ff) {
      setFormFfUid(ff.gameUid);
      setFormFfIgn(ff.inGameUsername);
    }
  }, [profile, user, gameProfiles]);

  const fetchTournaments = () => {
    setLoading(true);
    setFetchError(null);
    api.getTournaments({
      game: gameFilter !== 'ALL' ? gameFilter : undefined,
    })
      .then(res => {
        // Order upcoming tournaments by start time per design specification
        const list = res.tournaments || [];
        list.sort((a, b) => new Date(a.matchDateTime).getTime() - new Date(b.matchDateTime).getTime());
        setTournaments(list);
      })
      .catch(err => {
        setFetchError(err.message || 'Failed to load tournaments');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTournaments();
    setCurrentPage(1);
  }, [gameFilter]);

  // Pagination calculations
  const totalPages = Math.ceil(tournaments.length / itemsPerPage) || 1;
  const paginatedTournaments = tournaments.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const upcomingCount = tournaments.filter(
    t => t.status === 'Registration Open' || t.status === 'Starting Soon' || t.status === 'Upcoming'
  ).length;

  const userJoinedCount = user ? registeredTournamentIds.size : null;

  // Handle Profile Form Submit
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    setSavingProfile(true);
    setProfileSuccess(null);
    setProfileError(null);

    try {
      // 1. Update basic profile
      await api.updateUserProfile({
        username: formUsername.trim() || undefined,
        phone: formPhone.trim() || undefined,
      });

      // 2. Save BGMI profile if entered
      if (formBgmiUid.trim() && formBgmiIgn.trim()) {
        await api.saveGameProfile({
          game: 'BGMI',
          gameUid: formBgmiUid.trim(),
          inGameUsername: formBgmiIgn.trim(),
        });
      }

      // 3. Save Free Fire profile if entered
      if (formFfUid.trim() && formFfIgn.trim()) {
        await api.saveGameProfile({
          game: 'FreeFire',
          gameUid: formFfUid.trim(),
          inGameUsername: formFfIgn.trim(),
        });
      }

      await refreshMe();
      setProfileSuccess('Profile and game identities saved successfully.');
    } catch (err: any) {
      setProfileError(err.message || 'Failed to update profile. Please try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="relative min-h-screen text-white pb-24 overflow-hidden">
      {/* Decorative background watermark and ambient light per design doc */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 text-[140px] sm:text-[220px] font-black tracking-widest text-white/[0.015] uppercase">
          ARENA
        </div>
      </div>

      <div className="relative z-10 max-w-[1280px] mx-auto px-5 sm:px-8 pt-8 sm:pt-12">
        {/* Intro Section */}
        <section className="mb-6">
          <div className="eyebrow-10 text-[#f28b4b] mb-2 tracking-widest">
            PLAYER CONTROL CENTER
          </div>
          <h1 className="hero-heading text-white">Your arena.</h1>
          <p className="mt-3 text-sm sm:text-base text-[#b2b6bd] max-w-2xl leading-relaxed">
            Manage your verified gamer identity, track upcoming BGMI & Free Fire matches, and reserve tournament custom room slots.
          </p>
        </section>

        {/* Information Notice Callout */}
        <div
          role="note"
          className="mb-8 p-3.5 sm:p-4 bg-[#140e0a] border-l-2 border-[#f28b4b] rounded-r border-t border-r border-b border-white/5 flex items-start gap-3"
        >
          <Info size={16} className="text-[#f28b4b] shrink-0 mt-0.5" />
          <p className="text-xs text-[#b2b6bd] leading-relaxed">
            Tournament listings are live and updated in real time. Connect your BGMI & Free Fire game profiles to reserve room slots and receive automated kill bounties.
          </p>
        </div>

        {/* Tab Selection Bar (Overview & Edit profile) */}
        <div className="flex border-b border-white/10 mb-8" role="tablist">
          <button
            role="tab"
            aria-selected={currentTab === 'overview'}
            aria-controls="panel-overview"
            onClick={() => setTab('overview')}
            className={`pb-3 px-4 text-xs font-semibold tracking-wider transition-colors relative ${
              currentTab === 'overview'
                ? 'text-white'
                : 'text-[#858a94] hover:text-[#b2b6bd]'
            }`}
          >
            Overview
            {currentTab === 'overview' && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#f28b4b]" />
            )}
          </button>

          <button
            role="tab"
            aria-selected={currentTab === 'profile'}
            aria-controls="panel-profile"
            onClick={() => {
              if (!user) openAuthModal('login');
              else setTab('profile');
            }}
            className={`pb-3 px-4 text-xs font-semibold tracking-wider transition-colors relative ${
              currentTab === 'profile'
                ? 'text-white'
                : 'text-[#858a94] hover:text-[#b2b6bd]'
            }`}
          >
            Edit profile
            {currentTab === 'profile' && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#f28b4b]" />
            )}
          </button>
        </div>

        {/* 1. OVERVIEW TAB PANEL */}
        {currentTab === 'overview' && (
          <div id="panel-overview" role="tabpanel" className="space-y-10 animate-fadeIn">
            {/* Two Summary Tiles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Tile 1: Upcoming Tournaments */}
              <div className="p-5 bg-[#111111] border border-white/10 rounded-lg">
                <div className="text-[10px] uppercase font-semibold text-[#858a94] tracking-wider mb-2">
                  Upcoming Tournaments
                </div>
                <div className="text-3xl sm:text-4xl font-extrabold text-white font-mono-numbers">
                  {loading ? (
                    <span className="text-[#858a94] text-xl font-normal" role="status">Loading...</span>
                  ) : (
                    upcomingCount
                  )}
                </div>
              </div>

              {/* Tile 2: Your Registered Matches */}
              <div className="p-5 bg-[#111111] border border-white/10 rounded-lg">
                <div className="text-[10px] uppercase font-semibold text-[#858a94] tracking-wider mb-2">
                  Your Registered Matches
                </div>
                <div className="text-3xl sm:text-4xl font-extrabold text-[#f28b4b] font-mono-numbers">
                  {userJoinedCount !== null ? userJoinedCount : '—'}
                </div>
              </div>
            </div>

            {/* Tournaments Section */}
            <section aria-labelledby="active-tournaments-heading">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div>
                  <h2 id="active-tournaments-heading" className="section-heading text-white">
                    Active Tournaments
                  </h2>
                  <p className="text-xs text-[#858a94] mt-0.5">
                    Select a tournament to view details or register for verified room slots.
                  </p>
                </div>

                {/* Filter chips */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setGameFilter('ALL')}
                    className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                      gameFilter === 'ALL'
                        ? 'bg-white text-black'
                        : 'bg-[#181818] text-[#b2b6bd] hover:text-white border border-white/10'
                    }`}
                  >
                    All Games
                  </button>
                  <button
                    onClick={() => setGameFilter('BGMI')}
                    className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                      gameFilter === 'BGMI'
                        ? 'bg-[#c2d58a] text-black font-bold'
                        : 'bg-[#181818] text-[#c2d58a] hover:bg-[#202020] border border-[#c2d58a]/30'
                    }`}
                  >
                    BGMI
                  </button>
                  <button
                    onClick={() => setGameFilter('FreeFire')}
                    className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                      gameFilter === 'FreeFire'
                        ? 'bg-[#ffb178] text-black font-bold'
                        : 'bg-[#181818] text-[#ffb178] hover:bg-[#202020] border border-[#ffb178]/30'
                    }`}
                  >
                    Free Fire
                  </button>
                </div>
              </div>

              {/* Tournament Cards Grid (2-column desktop, 1-column mobile per design spec) */}
              <div className="pt-6">
                {loading ? (
                  <div role="status" className="py-20 text-center text-[#858a94] flex flex-col items-center gap-3">
                    <RefreshCw size={24} className="animate-spin text-[#f28b4b]" />
                    <span className="text-xs">Fetching active tournament listings...</span>
                  </div>
                ) : fetchError ? (
                  <div role="alert" className="p-6 bg-[#181111] border border-[#ff7b72]/30 rounded-lg text-center space-y-3">
                    <AlertCircle size={24} className="mx-auto text-[#ff7b72]" />
                    <p className="text-sm text-[#ff7b72]">{fetchError}</p>
                    <button
                      onClick={fetchTournaments}
                      className="px-4 py-1.5 rounded bg-[#181818] text-white text-xs border border-white/10 hover:border-white/20"
                    >
                      Retry
                    </button>
                  </div>
                ) : paginatedTournaments.length === 0 ? (
                  <div className="p-12 text-center bg-[#111111] border border-white/10 rounded-lg text-xs text-[#858a94]">
                    No tournaments available matching your criteria.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {paginatedTournaments.map(t => (
                      <TournamentCard
                        key={t.id || (t as any)._id || t.title}
                        tournament={t}
                        isRegistered={registeredTournamentIds.has(t.id)}
                        onSelect={onSelectTournament}
                        onJoin={onJoinTournament}
                        onViewRoom={onViewRoom}
                      />
                    ))}
                  </div>
                )}

                {/* Pagination Controls (4 cards per page, disabled at boundaries) */}
                {tournaments.length > itemsPerPage && (
                  <div className="flex items-center justify-between pt-6 border-t border-white/10 mt-6 text-xs text-[#858a94]">
                    <div>
                      Showing {(currentPage - 1) * itemsPerPage + 1}–
                      {Math.min(currentPage * itemsPerPage, tournaments.length)} of {tournaments.length} tournaments
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="px-3 py-1.5 rounded bg-[#111111] hover:bg-[#181818] border border-white/10 text-white disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors"
                      >
                        <ChevronLeft size={14} />
                        <span>Previous</span>
                      </button>
                      <span className="font-mono-numbers px-2 text-white">
                        {currentPage} / {totalPages}
                      </span>
                      <button
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="px-3 py-1.5 rounded bg-[#111111] hover:bg-[#181818] border border-white/10 text-white disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors"
                      >
                        <span>Next</span>
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {/* 2. EDIT PROFILE TAB PANEL */}
        {currentTab === 'profile' && (
          <div id="panel-profile" role="tabpanel" className="max-w-3xl animate-fadeIn">
            <div className="p-6 sm:p-8 bg-[#111111] border border-white/10 rounded-lg space-y-6">
              <div>
                <h2 className="section-heading text-white">Player Details</h2>
                <p className="text-xs text-[#858a94] mt-1">
                  Update your contact details and link game accounts for tournament verification.
                </p>
              </div>

              {profileSuccess && (
                <div role="status" className="p-3 bg-[#111811] border border-[#c2d58a]/40 text-[#c2d58a] rounded text-xs flex items-center gap-2">
                  <CheckCircle2 size={16} className="shrink-0" />
                  <span>{profileSuccess}</span>
                </div>
              )}

              {profileError && (
                <div role="alert" className="p-3 bg-[#181111] border border-[#ff7b72]/40 text-[#ff7b72] rounded text-xs flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{profileError}</span>
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="space-y-6">
                {/* Two-column field grid on wider screens */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Username (Optional per design doc) */}
                  <div>
                    <label className="block text-xs font-medium text-[#b2b6bd] mb-1.5">
                      Username <span className="text-[#858a94] text-[11px] font-normal">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={formUsername}
                      onChange={e => setFormUsername(e.target.value)}
                      placeholder="e.g. ApexPredator"
                      className="w-full bg-[#181818] border border-white/10 rounded px-3.5 py-2.5 text-xs text-white placeholder-[#858a94] transition-colors"
                    />
                  </div>

                  {/* Email (Read-only and visually muted per design doc) */}
                  <div>
                    <label className="block text-xs font-medium text-[#858a94] mb-1.5">
                      Email address <span className="text-[11px] font-normal">(read-only)</span>
                    </label>
                    <input
                      type="email"
                      readOnly
                      disabled
                      value={user?.email || 'player@arenax.gg'}
                      className="w-full bg-[#141414] border border-white/5 rounded px-3.5 py-2.5 text-xs text-[#858a94] cursor-not-allowed select-none"
                    />
                  </div>

                  {/* Phone Number */}
                  <div>
                    <label className="block text-xs font-medium text-[#b2b6bd] mb-1.5">
                      Phone number
                    </label>
                    <input
                      type="tel"
                      value={formPhone}
                      onChange={e => setFormPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full bg-[#181818] border border-white/10 rounded px-3.5 py-2.5 text-xs text-white placeholder-[#858a94] transition-colors"
                    />
                  </div>
                </div>

                {/* Game UIDs section */}
                <div className="pt-4 border-t border-white/5 space-y-4">
                  <div className="eyebrow-10 text-[#f28b4b]">
                    GAME PROFILES (BGMI & FREE FIRE)
                  </div>

                  {/* BGMI Fields */}
                  <div className="p-4 bg-[#141414] border border-[#c2d58a]/20 rounded space-y-3">
                    <span className="text-xs font-bold text-[#c2d58a]">BGMI Profile</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-[#858a94] mb-1">BGMI Game UID</label>
                        <input
                          type="text"
                          value={formBgmiUid}
                          onChange={e => setFormBgmiUid(e.target.value)}
                          placeholder="e.g. 5829104821"
                          className="w-full bg-[#181818] border border-white/10 rounded px-3 py-2 text-xs font-mono-numbers text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#858a94] mb-1">In-Game Username (IGN)</label>
                        <input
                          type="text"
                          value={formBgmiIgn}
                          onChange={e => setFormBgmiIgn(e.target.value)}
                          placeholder="e.g. ⚡ViperX"
                          className="w-full bg-[#181818] border border-white/10 rounded px-3 py-2 text-xs text-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Free Fire Fields */}
                  <div className="p-4 bg-[#141414] border border-[#ffb178]/20 rounded space-y-3">
                    <span className="text-xs font-bold text-[#ffb178]">Free Fire Profile</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-[#858a94] mb-1">Free Fire Game UID</label>
                        <input
                          type="text"
                          value={formFfUid}
                          onChange={e => setFormFfUid(e.target.value)}
                          placeholder="e.g. 918237461"
                          className="w-full bg-[#181818] border border-white/10 rounded px-3 py-2 text-xs font-mono-numbers text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#858a94] mb-1">In-Game Username (IGN)</label>
                        <input
                          type="text"
                          value={formFfIgn}
                          onChange={e => setFormFfIgn(e.target.value)}
                          placeholder="e.g. 🔥ShadowHunter"
                          className="w-full bg-[#181818] border border-white/10 rounded px-3 py-2 text-xs text-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Form Action */}
                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-6 py-2.5 rounded bg-[#f28b4b] hover:bg-[#f59e6c] disabled:opacity-50 text-black text-xs font-bold transition-colors shadow-md flex items-center gap-2 cursor-pointer"
                  >
                    {savingProfile ? (
                      <>
                        <RefreshCw size={14} className="animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <span>Save profile details</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
