import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import type { Tournament, Coupon, TournamentRegistration } from '../types';
import {
  Shield,
  Trophy,
  Users,
  DollarSign,
  Plus,
  Edit,
  Trash2,
  KeyRound,
  Ticket,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Search,
  Download,
  Send,
  Crosshair,
  Flame,
  Clock,
  Eye,
  Check,
  Award,
  X,
} from 'lucide-react';

export const AdminPage: React.FC = () => {
  const { user, isAdmin, openAuthModal } = useAuth();

  const [activeTab, setActiveTab] = useState<'overview' | 'tournaments' | 'participants' | 'rooms' | 'coupons' | 'results'>('overview');

  // Overview stats
  const [stats, setStats] = useState<any>(null);
  const [recentRegs, setRecentRegs] = useState<any[]>([]);

  // Tournaments state
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editTourn, setEditTourn] = useState<Tournament | null>(null);

  // New Tournament Form State
  const [newTitle, setNewTitle] = useState('');
  const [newGame, setNewGame] = useState<'BGMI' | 'FreeFire'>('BGMI');
  const [newMap, setNewMap] = useState('Erangel');
  const [newType, setNewType] = useState<'Solo' | 'Duo' | 'Squad'>('Squad');
  const [newEntryFee, setNewEntryFee] = useState(50);
  const [newPrizePool, setNewPrizePool] = useState(5000);
  const [newFirstPrize, setNewFirstPrize] = useState(2500);
  const [newPerKill, setNewPerKill] = useState(25);
  const [newMaxSlots, setNewMaxSlots] = useState(100);
  const [newMatchTime, setNewMatchTime] = useState(
    new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 16)
  );
  const [newRules, setNewRules] = useState('Mobile phones only.\nRoom ID unlocks 20 min before match.\nEmulators strictly forbidden.');

  // Participants state
  const [selectedTournId, setSelectedTournId] = useState<string>('');
  const [participants, setParticipants] = useState<any[]>([]);
  const [participantSearch, setParticipantSearch] = useState('');

  // Room state
  const [roomTournId, setRoomTournId] = useState<string>('');
  const [roomId, setRoomId] = useState('');
  const [roomPassword, setRoomPassword] = useState('');
  const [roomNotes, setRoomNotes] = useState('Join on your registered slot.');
  const [notifyPlayers, setNotifyPlayers] = useState(true);
  const [roomSuccessMsg, setRoomSuccessMsg] = useState<string | null>(null);

  // Coupons state
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<'fixed' | 'percentage'>('fixed');
  const [couponVal, setCouponVal] = useState(50);
  const [couponMaxUses, setCouponMaxUses] = useState(100);
  const [couponMinPurchase, setCouponMinPurchase] = useState(0);

  // Results state
  const [resultsTournId, setResultsTournId] = useState<string>('');
  const [standingsInput, setStandingsInput] = useState<
    { position: number; playerName: string; gameUid: string; kills: number }[]
  >([
    { position: 1, playerName: '', gameUid: '', kills: 0 },
    { position: 2, playerName: '', gameUid: '', kills: 0 },
    { position: 3, playerName: '', gameUid: '', kills: 0 },
  ]);
  const [resultsMsg, setResultsMsg] = useState<string | null>(null);

  const fetchOverview = async () => {
    try {
      const res = await api.getAdminOverview();
      setStats(res.stats);
      setRecentRegs(res.recentRegistrations);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTournaments = async () => {
    try {
      const res = await api.getAdminTournaments();
      setTournaments(res.tournaments);
      if (res.tournaments.length > 0 && !selectedTournId) {
        setSelectedTournId(res.tournaments[0].id);
        setRoomTournId(res.tournaments[0].id);
        setResultsTournId(res.tournaments[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCoupons = async () => {
    try {
      const res = await api.getCoupons();
      setCoupons(res.coupons);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      setLoading(true);
      Promise.all([fetchOverview(), fetchTournaments(), fetchCoupons()]).finally(() =>
        setLoading(false)
      );
    }
  }, [isAdmin]);

  // Load participants when selected tournament changes
  useEffect(() => {
    if (selectedTournId && isAdmin) {
      api.getTournamentParticipants(selectedTournId)
        .then(res => setParticipants(res.participants))
        .catch(err => console.error(err));
    }
  }, [selectedTournId, isAdmin]);

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full p-6 bg-[#111111] border border-white/10 rounded-xl text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 rounded-full bg-[#f28b4b]/10 border border-[#f28b4b]/30 text-[#f28b4b] flex items-center justify-center mx-auto">
            <Shield size={28} />
          </div>
          <h2 className="text-xl font-bold text-white">Administrator Access Required</h2>
          <p className="text-xs text-[#858a94]">
            This portal is restricted to Arena X platform organizers and administrators. Log in with admin credentials to manage tournaments, rooms, coupons, and results.
          </p>
          <div className="pt-2">
            <button
              onClick={() => openAuthModal('login')}
              className="w-full py-2.5 px-4 bg-[#f28b4b] hover:bg-[#f59e6c] text-black font-bold rounded-md text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg"
            >
              <Shield size={16} />
              <span>Sign In as Administrator</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Create tournament handler
  const handleCreateTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createTournament({
        title: newTitle,
        game: newGame,
        map: newMap,
        matchType: newType,
        entryFee: Number(newEntryFee),
        prizePool: Number(newPrizePool),
        firstPrize: Number(newFirstPrize),
        perKillReward: Number(newPerKill),
        maxSlots: Number(newMaxSlots),
        matchDateTime: new Date(newMatchTime).toISOString(),
        rules: newRules.split('\n').filter(r => r.trim().length > 0),
      });
      setCreateModalOpen(false);
      await fetchTournaments();
      await fetchOverview();
    } catch (err: any) {
      alert(err.message || 'Failed to create tournament');
    }
  };

  // Change tournament status
  const handleStatusChange = async (tournId: string, status: any) => {
    try {
      await api.updateTournament(tournId, { status });
      await fetchTournaments();
      await fetchOverview();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Remove participant
  const handleRemoveParticipant = async (regId: string) => {
    if (!confirm('Remove this participant and refund slot?')) return;
    try {
      await api.removeParticipant(selectedTournId, regId);
      const res = await api.getTournamentParticipants(selectedTournId);
      setParticipants(res.participants);
      await fetchTournaments();
      await fetchOverview();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Export participants
  const exportParticipantsCsv = () => {
    if (participants.length === 0) return;
    const headers = ['SlotNumber', 'RegistrationId', 'Username', 'GameUID', 'Email', 'Phone', 'Paid'];
    const rows = participants.map(p => [
      p.slotNumber,
      p.registrationId,
      p.inGameUsername,
      p.gameUid,
      p.userEmail || '',
      p.userPhone || '',
      p.finalAmountPaid,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].map(e => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `participants_${selectedTournId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Save room credentials
  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoomSuccessMsg(null);
    try {
      await api.updateRoomCredentials(roomTournId, {
        roomId: roomId.trim(),
        roomPassword: roomPassword.trim(),
        releaseNotes: roomNotes,
        notifyUsers: notifyPlayers,
      });
      setRoomSuccessMsg('Room credentials saved and notifications pushed to all registered players!');
      setTimeout(() => setRoomSuccessMsg(null), 3000);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Create coupon
  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createCoupon({
        code: couponCode.trim().toUpperCase(),
        discountType: couponType,
        discountValue: Number(couponVal),
        maxUses: Number(couponMaxUses),
        minPurchase: Number(couponMinPurchase),
      });
      setCouponCode('');
      await fetchCoupons();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Toggle coupon
  const handleToggleCoupon = async (id: string) => {
    try {
      await api.toggleCoupon(id);
      await fetchCoupons();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Publish Results
  const handlePublishResults = async (e: React.FormEvent) => {
    e.preventDefault();
    setResultsMsg(null);
    try {
      const res = await api.publishResults(resultsTournId, {
        standings: standingsInput.filter(s => s.playerName.trim().length > 0),
        isApproved: true,
        isPublished: true,
      });
      setResultsMsg('Results declared, prize money automatically credited to player wallets!');
      await fetchTournaments();
      await fetchOverview();
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
        <div className="w-14 h-14 rounded-full bg-[#f28b4b]/10 border border-[#f28b4b]/20 flex items-center justify-center text-[#f28b4b] mb-4">
          <Shield size={28} />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">Administrator Access Required</h2>
        <p className="text-sm text-[#858a94] max-w-md mb-6">
          This portal is reserved strictly for authorized Arena X tournament administrators.
        </p>
        <button
          onClick={() => openAuthModal('login')}
          className="px-5 py-2.5 bg-[#f28b4b] hover:bg-[#f59e6c] text-black text-xs font-bold rounded uppercase tracking-wider cursor-pointer"
        >
          Log In as Admin
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-24">
      {/* Admin Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded bg-[#f28b4b]/10 border border-[#f28b4b]/30 text-[#f28b4b] text-xs font-semibold mb-1">
            <Shield size={13} />
            <span className="eyebrow-10 text-[#f28b4b]">ADMINISTRATOR CONTROL PANEL</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Arena X Tournament Operations</h1>
        </div>

        <button
          onClick={() => setCreateModalOpen(true)}
          className="px-4 py-2 bg-[#f28b4b] hover:bg-[#f59e6c] text-black font-bold text-xs rounded-md transition-colors flex items-center gap-1.5 self-start cursor-pointer shadow-md"
        >
          <Plus size={16} />
          <span>Create Tournament</span>
        </button>
      </div>

      {/* Admin Tabs */}
      <div className="flex border-b border-white/10 mt-6 bg-[#0c0c0c] rounded-t-lg overflow-x-auto text-xs font-bold">
        <button
          onClick={() => setActiveTab('overview')}
          className={`py-3 px-4 border-b-2 transition-all shrink-0 ${
            activeTab === 'overview' ? 'border-[#f28b4b] text-white bg-[#181818]' : 'border-transparent text-[#858a94] hover:text-white'
          }`}
        >
          Dashboard Overview
        </button>
        <button
          onClick={() => setActiveTab('tournaments')}
          className={`py-3 px-4 border-b-2 transition-all shrink-0 ${
            activeTab === 'tournaments' ? 'border-[#f28b4b] text-white bg-[#181818]' : 'border-transparent text-[#858a94] hover:text-white'
          }`}
        >
          Tournaments ({tournaments.length})
        </button>
        <button
          onClick={() => setActiveTab('participants')}
          className={`py-3 px-4 border-b-2 transition-all shrink-0 ${
            activeTab === 'participants' ? 'border-[#f28b4b] text-white bg-[#181818]' : 'border-transparent text-[#858a94] hover:text-white'
          }`}
        >
          Participants & Slots
        </button>
        <button
          onClick={() => setActiveTab('rooms')}
          className={`py-3 px-4 border-b-2 transition-all shrink-0 ${
            activeTab === 'rooms' ? 'border-[#f28b4b] text-white bg-[#181818]' : 'border-transparent text-[#858a94] hover:text-white'
          }`}
        >
          Custom Room Manager
        </button>
        <button
          onClick={() => setActiveTab('coupons')}
          className={`py-3 px-4 border-b-2 transition-all shrink-0 ${
            activeTab === 'coupons' ? 'border-[#f28b4b] text-white bg-[#181818]' : 'border-transparent text-[#858a94] hover:text-white'
          }`}
        >
          Coupon Engine
        </button>
        <button
          onClick={() => setActiveTab('results')}
          className={`py-3 px-4 border-b-2 transition-all shrink-0 ${
            activeTab === 'results' ? 'border-[#f28b4b] text-white bg-[#181818]' : 'border-transparent text-[#858a94] hover:text-white'
          }`}
        >
          Results & Payouts
        </button>
      </div>

      <div className="pt-6">
        {/* 1. OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 bg-[#101318] border border-white/10 rounded-xl">
                <span className="text-[10px] text-[#656a76] uppercase font-bold tracking-wider">Total Revenue</span>
                <div className="text-2xl font-black text-emerald-400 font-mono-numbers mt-1">
                  ₹{stats?.totalRevenue || 0}
                </div>
                <div className="text-[10px] text-[#656a76]">From tournament registrations</div>
              </div>

              <div className="p-4 bg-[#101318] border border-white/10 rounded-xl">
                <span className="text-[10px] text-[#656a76] uppercase font-bold tracking-wider">Total Players</span>
                <div className="text-2xl font-black text-white font-mono-numbers mt-1">
                  {stats?.totalUsers || 0}
                </div>
                <div className="text-[10px] text-[#656a76]">Registered user accounts</div>
              </div>

              <div className="p-4 bg-[#101318] border border-white/10 rounded-xl">
                <span className="text-[10px] text-[#656a76] uppercase font-bold tracking-wider">Active Lobbies</span>
                <div className="text-2xl font-black text-amber-400 font-mono-numbers mt-1">
                  {stats?.activeTournaments || 0}
                </div>
                <div className="text-[10px] text-[#656a76]">Open / Starting / Live</div>
              </div>

              <div className="p-4 bg-[#101318] border border-white/10 rounded-xl">
                <span className="text-[10px] text-[#656a76] uppercase font-bold tracking-wider">Registrations</span>
                <div className="text-2xl font-black text-purple-400 font-mono-numbers mt-1">
                  {stats?.totalRegistrations || 0}
                </div>
                <div className="text-[10px] text-[#656a76]">Total slots booked</div>
              </div>
            </div>

            {/* Recent Registrations Table */}
            <div className="p-5 bg-[#101318] border border-white/10 rounded-xl space-y-4">
              <span className="eyebrow">RECENT TOURNAMENT REGISTRATIONS</span>
              <div className="divide-y divide-white/5 border border-white/5 rounded-lg overflow-hidden bg-[#141820] text-xs">
                <div className="grid grid-cols-12 p-3 bg-[#0e1116] font-semibold text-[#656a76] text-[11px] uppercase">
                  <div className="col-span-4">Tournament</div>
                  <div className="col-span-3">Reg ID / Slot</div>
                  <div className="col-span-3">In-Game Handle</div>
                  <div className="col-span-2 text-right">Fee</div>
                </div>

                {recentRegs.map((r: any) => (
                  <div key={r.id} className="grid grid-cols-12 p-3 items-center hover:bg-[#1a1f28]">
                    <div className="col-span-4">
                      <div className="font-semibold text-white truncate">{r.tournamentTitle}</div>
                      <div className="text-[10px] text-[#656a76]">{r.game}</div>
                    </div>
                    <div className="col-span-3">
                      <span className="font-mono-numbers text-amber-300 font-medium">{r.registrationId}</span>
                      <div className="text-[10px] text-[#656a76]">Slot #{r.slotNumber}</div>
                    </div>
                    <div className="col-span-3">
                      <div className="text-white font-medium">{r.inGameUsername}</div>
                      <div className="text-[10px] text-[#656a76] font-mono-numbers">{r.gameUid}</div>
                    </div>
                    <div className="col-span-2 text-right font-mono-numbers font-semibold text-emerald-400">
                      ₹{r.finalAmountPaid}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. TOURNAMENTS MANAGEMENT */}
        {activeTab === 'tournaments' && (
          <div className="space-y-4">
            <div className="divide-y divide-white/5 border border-white/10 rounded-xl overflow-hidden bg-[#101318]">
              {tournaments.map(t => (
                <div key={t.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-2.5 py-1 rounded text-xs font-black uppercase ${
                        t.game === 'BGMI' ? 'bg-amber-500/20 text-amber-400' : 'bg-orange-500/20 text-orange-400'
                      }`}
                    >
                      {t.game}
                    </span>
                    <div>
                      <h4 className="font-bold text-white text-sm">{t.title}</h4>
                      <div className="text-xs text-[#656a76]">
                        {t.map} • {t.matchType} • Prize ₹{t.prizePool} • Slots {t.registeredCount}/{t.maxSlots}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 flex-wrap">
                    <select
                      value={t.status}
                      onChange={e => handleStatusChange(t.id, e.target.value)}
                      className="bg-[#171b22] border border-white/10 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500 font-semibold"
                    >
                      <option value="Registration Open">Registration Open</option>
                      <option value="Starting Soon">Starting Soon</option>
                      <option value="Live">Match Live</option>
                      <option value="Registration Closed">Registration Closed</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>

                    <button
                      onClick={() => { setSelectedTournId(t.id); setActiveTab('participants'); }}
                      className="px-3 py-1.5 rounded-md bg-[#171b22] hover:bg-[#202530] text-xs text-[#b2b6bd] hover:text-white"
                    >
                      Participants ({t.registeredCount})
                    </button>

                    <button
                      onClick={() => { setRoomTournId(t.id); setActiveTab('rooms'); }}
                      className="px-3 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold"
                    >
                      Room Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. PARTICIPANTS MANAGEMENT */}
        {activeTab === 'participants' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-[#101318] border border-white/10 rounded-xl">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-[#b2b6bd]">Select Tournament:</span>
                <select
                  value={selectedTournId}
                  onChange={e => setSelectedTournId(e.target.value)}
                  className="bg-[#171b22] border border-white/10 rounded-md px-3 py-1.5 text-xs text-white"
                >
                  {tournaments.map(t => (
                    <option key={t.id} value={t.id}>{t.title} ({t.game})</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={exportParticipantsCsv}
                  disabled={participants.length === 0}
                  className="px-3 py-1.5 bg-[#171b22] hover:bg-[#202530] text-white text-xs font-semibold rounded-md border border-white/10 flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Download size={14} />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Participants list table */}
            <div className="divide-y divide-white/5 border border-white/10 rounded-xl overflow-hidden bg-[#101318] text-xs">
              <div className="grid grid-cols-12 p-3 bg-[#0e1116] font-semibold text-[#656a76] text-[11px] uppercase">
                <div className="col-span-1">Slot</div>
                <div className="col-span-3">In-Game IGN / UID</div>
                <div className="col-span-3">Registration ID</div>
                <div className="col-span-3">User Contact</div>
                <div className="col-span-2 text-right">Action</div>
              </div>

              {participants.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#656a76]">No participants registered for this match yet.</div>
              ) : (
                participants.map(p => (
                  <div key={p.id} className="grid grid-cols-12 p-3 items-center hover:bg-[#141820]">
                    <div className="col-span-1 font-mono-numbers font-bold text-amber-400">
                      #{p.slotNumber}
                    </div>
                    <div className="col-span-3">
                      <div className="font-semibold text-white">{p.inGameUsername}</div>
                      <div className="text-[10px] text-[#656a76] font-mono-numbers">{p.gameUid}</div>
                    </div>
                    <div className="col-span-3 font-mono-numbers text-white/90">
                      {p.registrationId}
                    </div>
                    <div className="col-span-3 text-[#b2b6bd]">
                      <div>{p.userEmail}</div>
                      <div className="text-[10px] text-[#656a76] font-mono-numbers">{p.userPhone}</div>
                    </div>
                    <div className="col-span-2 text-right">
                      <button
                        onClick={() => handleRemoveParticipant(p.id)}
                        className="px-2.5 py-1 text-[11px] text-red-400 hover:bg-red-950/40 border border-red-500/20 rounded-md transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 4. ROOM MANAGEMENT */}
        {activeTab === 'rooms' && (
          <div className="max-w-2xl bg-[#101318] border border-white/10 rounded-xl p-6 space-y-5">
            <div>
              <span className="eyebrow text-amber-400">CUSTOM ROOM CREDENTIALS MANAGER</span>
              <h3 className="text-lg font-bold text-white mt-1">Assign Room ID & Password</h3>
              <p className="text-xs text-[#b2b6bd] mt-1">
                Enter the custom room credentials created in BGMI or Free Fire. Registered players will be able to access these details 20 minutes before kickoff.
              </p>
            </div>

            {roomSuccessMsg && (
              <div className="p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-md text-emerald-300 text-xs flex items-center gap-2">
                <Check size={16} />
                <span>{roomSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveRoom} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#b2b6bd] mb-1">Target Tournament</label>
                <select
                  value={roomTournId}
                  onChange={e => setRoomTournId(e.target.value)}
                  className="w-full bg-[#171b22] border border-white/10 rounded-md px-3.5 py-2.5 text-xs text-white"
                >
                  {tournaments.map(t => (
                    <option key={t.id} value={t.id}>{t.title} ({t.game} - {t.map})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#b2b6bd] mb-1">Room ID</label>
                  <input
                    type="text"
                    required
                    value={roomId}
                    onChange={e => setRoomId(e.target.value)}
                    placeholder="e.g. 9481023"
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3.5 py-2.5 text-xs font-mono-numbers text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#b2b6bd] mb-1">Room Password</label>
                  <input
                    type="text"
                    required
                    value={roomPassword}
                    onChange={e => setRoomPassword(e.target.value)}
                    placeholder="e.g. ARENA-77"
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3.5 py-2.5 text-xs font-mono-numbers text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#b2b6bd] mb-1">Release Notes / Slot Reminder</label>
                <input
                  type="text"
                  value={roomNotes}
                  onChange={e => setRoomNotes(e.target.value)}
                  placeholder="Join strictly in your registered slot number"
                  className="w-full bg-[#171b22] border border-white/10 rounded-md px-3.5 py-2.5 text-xs text-white"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="notify"
                  checked={notifyPlayers}
                  onChange={e => setNotifyPlayers(e.target.checked)}
                  className="rounded text-amber-500"
                />
                <label htmlFor="notify" className="text-xs text-[#b2b6bd] cursor-pointer">
                  Send instant in-app notification to all registered players
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                <Send size={15} />
                <span>Save & Broadcast Room Credentials</span>
              </button>
            </form>
          </div>
        )}

        {/* 5. COUPONS */}
        {activeTab === 'coupons' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Create Coupon Form */}
            <div className="p-5 bg-[#101318] border border-white/10 rounded-xl space-y-4 lg:col-span-1">
              <span className="eyebrow text-amber-400">CREATE COUPON CODE</span>
              <form onSubmit={handleCreateCoupon} className="space-y-3">
                <div>
                  <label className="block text-[11px] text-[#656a76] mb-1">Coupon Code</label>
                  <input
                    type="text"
                    required
                    value={couponCode}
                    onChange={e => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="e.g. FREE100"
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs font-mono-numbers uppercase text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-[#656a76] mb-1">Discount Type</label>
                    <select
                      value={couponType}
                      onChange={e => setCouponType(e.target.value as any)}
                      className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs text-white"
                    >
                      <option value="fixed">Fixed ₹</option>
                      <option value="percentage">Percent %</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#656a76] mb-1">Value</label>
                    <input
                      type="number"
                      required
                      value={couponVal}
                      onChange={e => setCouponVal(Number(e.target.value))}
                      className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs font-mono-numbers text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-[#656a76] mb-1">Usage Limit</label>
                  <input
                    type="number"
                    value={couponMaxUses}
                    onChange={e => setCouponMaxUses(Number(e.target.value))}
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs font-mono-numbers text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-white hover:bg-neutral-200 text-black font-semibold text-xs rounded-md transition-colors"
                >
                  Create Coupon
                </button>
              </form>
            </div>

            {/* Coupons List */}
            <div className="lg:col-span-2 divide-y divide-white/5 border border-white/10 rounded-xl overflow-hidden bg-[#101318] text-xs">
              <div className="p-4 bg-[#0e1116] font-semibold text-[#656a76] flex items-center justify-between">
                <span>ACTIVE & CONFIGURED COUPONS</span>
                <span className="font-mono-numbers">{coupons.length} coupons</span>
              </div>
              {coupons.map(c => (
                <div key={c.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-numbers font-black text-amber-400 text-sm">{c.code}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] bg-[#171b22] text-white">
                        {c.discountType === 'fixed' ? `₹${c.discountValue} OFF` : `${c.discountValue}% OFF`}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#656a76] mt-1 font-mono-numbers">
                      Used: {c.currentUses} / {c.maxUses} times
                    </div>
                  </div>

                  <button
                    onClick={() => handleToggleCoupon(c.id)}
                    className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                      c.isActive
                        ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-500/30'
                        : 'bg-zinc-900 text-zinc-500 border border-zinc-700'
                    }`}
                  >
                    {c.isActive ? 'Active' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. RESULTS & REWARDS MANAGEMENT */}
        {activeTab === 'results' && (
          <div className="max-w-2xl bg-[#101318] border border-white/10 rounded-xl p-6 space-y-5">
            <div>
              <span className="eyebrow text-emerald-400">MATCH RESULTS & AUTOMATED REWARDS</span>
              <h3 className="text-lg font-bold text-white mt-1">Declare Winners & Distribute Prizes</h3>
              <p className="text-xs text-[#b2b6bd] mt-1">
                Enter match standings and kills. Player kill bounties and position rewards will be computed and credited to their Arena X wallet instantly.
              </p>
            </div>

            {resultsMsg && (
              <div className="p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-md text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle size={16} />
                <span>{resultsMsg}</span>
              </div>
            )}

            <form onSubmit={handlePublishResults} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#b2b6bd] mb-1">Target Tournament</label>
                <select
                  value={resultsTournId}
                  onChange={e => setResultsTournId(e.target.value)}
                  className="w-full bg-[#171b22] border border-white/10 rounded-md px-3.5 py-2.5 text-xs text-white"
                >
                  {tournaments.map(t => (
                    <option key={t.id} value={t.id}>{t.title} ({t.game} - {t.map})</option>
                  ))}
                </select>
              </div>

              {/* Standings inputs */}
              <div className="space-y-3 pt-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#b2b6bd] block">
                  Top Player Standings
                </label>

                {standingsInput.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center p-3 bg-[#171b22] border border-white/5 rounded-lg text-xs">
                    <div className="col-span-2 font-bold font-mono-numbers text-amber-400">
                      #{row.position} Place
                    </div>
                    <div className="col-span-4">
                      <input
                        type="text"
                        placeholder="Player In-Game Name"
                        value={row.playerName}
                        onChange={e => {
                          const copy = [...standingsInput];
                          copy[idx].playerName = e.target.value;
                          setStandingsInput(copy);
                        }}
                        className="w-full bg-[#101318] border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div className="col-span-4">
                      <input
                        type="text"
                        placeholder="Game UID"
                        value={row.gameUid}
                        onChange={e => {
                          const copy = [...standingsInput];
                          copy[idx].gameUid = e.target.value;
                          setStandingsInput(copy);
                        }}
                        className="w-full bg-[#101318] border border-white/10 rounded px-2.5 py-1.5 text-xs font-mono-numbers text-white"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        placeholder="Kills"
                        value={row.kills}
                        onChange={e => {
                          const copy = [...standingsInput];
                          copy[idx].kills = Number(e.target.value);
                          setStandingsInput(copy);
                        }}
                        className="w-full bg-[#101318] border border-white/10 rounded px-2.5 py-1.5 text-xs font-mono-numbers text-emerald-400 text-center font-bold"
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    setStandingsInput([
                      ...standingsInput,
                      { position: standingsInput.length + 1, playerName: '', gameUid: '', kills: 0 },
                    ]);
                  }}
                  className="text-xs text-amber-400 hover:underline flex items-center gap-1 font-semibold"
                >
                  <Plus size={14} /> Add Position #{standingsInput.length + 1}
                </button>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md mt-4"
              >
                <Award size={16} />
                <span>Publish Official Results & Credit Wallets</span>
              </button>
            </form>
          </div>
        )}
      </div>

      {/* CREATE TOURNAMENT MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-xl bg-[#101318] border border-white/10 rounded-xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#0b0e12]">
              <span className="eyebrow">CREATE NEW ESPORTS TOURNAMENT</span>
              <button onClick={() => setCreateModalOpen(false)} className="text-[#b2b6bd] hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateTournament} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-[#b2b6bd] mb-1">Tournament Title</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="e.g. BGMI Pro Erangel Squad Championship"
                  className="w-full bg-[#171b22] border border-white/10 rounded-md px-3.5 py-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#b2b6bd] mb-1">Game</label>
                  <select
                    value={newGame}
                    onChange={e => {
                      const g = e.target.value as any;
                      setNewGame(g);
                      setNewMap(g === 'BGMI' ? 'Erangel' : 'Bermuda');
                    }}
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs text-white"
                  >
                    <option value="BGMI">BGMI</option>
                    <option value="FreeFire">Free Fire</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#b2b6bd] mb-1">Map</label>
                  <select
                    value={newMap}
                    onChange={e => setNewMap(e.target.value)}
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs text-white"
                  >
                    {newGame === 'BGMI' ? (
                      <>
                        <option value="Erangel">Erangel</option>
                        <option value="Miramar">Miramar</option>
                        <option value="Sanhok">Sanhok</option>
                        <option value="Vikendi">Vikendi</option>
                      </>
                    ) : (
                      <>
                        <option value="Bermuda">Bermuda</option>
                        <option value="Purgatory">Purgatory</option>
                        <option value="Kalahari">Kalahari</option>
                        <option value="Alpine">Alpine</option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#b2b6bd] mb-1">Type</label>
                  <select
                    value={newType}
                    onChange={e => setNewType(e.target.value as any)}
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs text-white"
                  >
                    <option value="Solo">Solo</option>
                    <option value="Duo">Duo</option>
                    <option value="Squad">Squad</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[#656a76] mb-1">Entry Fee (₹)</label>
                  <input
                    type="number"
                    value={newEntryFee}
                    onChange={e => setNewEntryFee(Number(e.target.value))}
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs font-mono-numbers text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#656a76] mb-1">Prize Pool (₹)</label>
                  <input
                    type="number"
                    value={newPrizePool}
                    onChange={e => setNewPrizePool(Number(e.target.value))}
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs font-mono-numbers text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#656a76] mb-1">1st Prize (₹)</label>
                  <input
                    type="number"
                    value={newFirstPrize}
                    onChange={e => setNewFirstPrize(Number(e.target.value))}
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs font-mono-numbers text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#656a76] mb-1">Per Kill (₹)</label>
                  <input
                    type="number"
                    value={newPerKill}
                    onChange={e => setNewPerKill(Number(e.target.value))}
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs font-mono-numbers text-emerald-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#b2b6bd] mb-1">Max Player Slots</label>
                  <input
                    type="number"
                    value={newMaxSlots}
                    onChange={e => setNewMaxSlots(Number(e.target.value))}
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3.5 py-2 text-xs font-mono-numbers text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#b2b6bd] mb-1">Match Kickoff Date & Time</label>
                  <input
                    type="datetime-local"
                    value={newMatchTime}
                    onChange={e => setNewMatchTime(e.target.value)}
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#b2b6bd] mb-1">Tournament Rules (One per line)</label>
                <textarea
                  rows={3}
                  value={newRules}
                  onChange={e => setNewRules(e.target.value)}
                  className="w-full bg-[#171b22] border border-white/10 rounded-md p-3 text-xs text-white leading-relaxed"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 bg-[#171b22] text-[#b2b6bd] rounded-md text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-md text-xs"
                >
                  Create & Launch Tournament
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
