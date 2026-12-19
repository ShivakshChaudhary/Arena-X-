import React, { useState, useEffect } from 'react';
import type { Tournament, TournamentRegistration } from '../types';
import { api } from '../api';
import {
  Trophy,
  Calendar,
  Clock,
  KeyRound,
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  Crosshair,
  Flame,
  ArrowRight,
  ExternalLink,
  RefreshCw,
  Lock,
  Unlock,
  Copy,
  Check,
} from 'lucide-react';

interface MyTournamentsPageProps {
  onSelectTournament: (tournament: Tournament) => void;
  onViewRoom: (tournament: Tournament) => void;
  onBrowseTournaments: () => void;
}

export const MyTournamentsPage: React.FC<MyTournamentsPageProps> = ({
  onSelectTournament,
  onViewRoom,
  onBrowseTournaments,
}) => {
  const [activeTab, setActiveTab] = useState<'upcoming' | 'live' | 'completed' | 'cancelled'>('upcoming');
  const [data, setData] = useState<{
    all: any[];
    upcoming: any[];
    live: any[];
    completed: any[];
    cancelled: any[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchMyTournaments = () => {
    setLoading(true);
    api.getMyRegistrations()
      .then(res => setData(res))
      .catch(err => console.error('Failed to fetch user registrations:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchMyTournaments();
  }, []);

  const handleCopy = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const currentList = data ? data[activeTab] || [] : [];

  return (
    <div className="min-h-screen bg-[#050505] text-white py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-24">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <span className="eyebrow-10 text-[#f28b4b]">PARTICIPANT DASHBOARD</span>
          <h1 className="text-2xl sm:text-3xl font-black text-white mt-0.5 tracking-tight">My Joined Tournaments</h1>
          <p className="text-xs text-[#858a94] mt-1">
            Track your match schedules, assigned slots, and access official custom room credentials.
          </p>
        </div>

        <button
          onClick={onBrowseTournaments}
          className="px-4 py-2 bg-[#f28b4b] hover:bg-[#f59e6c] text-black font-bold text-xs rounded-md transition-colors self-start flex items-center gap-1.5 cursor-pointer shadow-md"
        >
          <span>Find More Matches</span>
          <ArrowRight size={14} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/10 mt-6 bg-[#0c0c0c] rounded-t-lg overflow-x-auto">
        <button
          onClick={() => setActiveTab('upcoming')}
          className={`py-3 px-5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'upcoming'
              ? 'border-[#f28b4b] text-white bg-[#181818]'
              : 'border-transparent text-[#858a94] hover:text-white'
          }`}
        >
          <span>Upcoming Matches</span>
          {data?.upcoming?.length ? (
            <span className="px-1.5 py-0.5 rounded-full bg-[#f28b4b]/20 text-[#f28b4b] font-mono-numbers text-[10px]">
              {data.upcoming.length}
            </span>
          ) : null}
        </button>

        <button
          onClick={() => setActiveTab('live')}
          className={`py-3 px-5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'live'
              ? 'border-red-500 text-red-400 bg-red-950/20'
              : 'border-transparent text-[#858a94] hover:text-white'
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping"></span>
          <span>Live Now</span>
          {data?.live?.length ? (
            <span className="px-1.5 py-0.5 rounded-full bg-red-500/30 text-red-300 font-mono-numbers text-[10px]">
              {data.live.length}
            </span>
          ) : null}
        </button>

        <button
          onClick={() => setActiveTab('completed')}
          className={`py-3 px-5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'completed'
              ? 'border-purple-500 text-purple-300 bg-purple-950/20'
              : 'border-transparent text-[#858a94] hover:text-white'
          }`}
        >
          <span>Completed Matches</span>
          {data?.completed?.length ? (
            <span className="px-1.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-mono-numbers text-[10px]">
              {data.completed.length}
            </span>
          ) : null}
        </button>

        <button
          onClick={() => setActiveTab('cancelled')}
          className={`py-3 px-5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'cancelled'
              ? 'border-zinc-500 text-zinc-300 bg-[#181818]'
              : 'border-transparent text-[#858a94] hover:text-white'
          }`}
        >
          <span>Cancelled</span>
        </button>
      </div>

      {/* Tournaments List */}
      <div className="pt-6">
        {loading ? (
          <div className="py-20 text-center text-[#656a76] flex flex-col items-center gap-2">
            <RefreshCw size={24} className="animate-spin text-amber-400" />
            <span className="text-xs">Loading your tournament registrations...</span>
          </div>
        ) : currentList.length === 0 ? (
          <div className="py-16 text-center bg-[#101318] border border-white/5 rounded-xl space-y-3">
            <Trophy size={32} className="mx-auto text-[#656a76]" />
            <h3 className="font-semibold text-white text-base">No {activeTab} tournaments</h3>
            <p className="text-xs text-[#b2b6bd] max-w-sm mx-auto">
              You haven't joined any tournaments in this category yet. Explore available lobbies and reserve your slot!
            </p>
            <button
              onClick={onBrowseTournaments}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs rounded-md"
            >
              Browse Open Tournaments
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {currentList.map(item => {
              const reg = item.registration as TournamentRegistration;
              const tourn = item.tournament as Tournament;
              const isBgmi = tourn?.game === 'BGMI';
              const matchDate = tourn ? new Date(tourn.matchDateTime) : new Date();

              return (
                <div
                  key={reg.id}
                  className="bg-[#111111] hover:bg-[#141414] border border-white/10 rounded-xl p-4 sm:p-5 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  {/* Left: Tournament & User Details */}
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${
                        isBgmi
                          ? 'bg-[#c2d58a]/20 border border-[#c2d58a]/40 text-[#c2d58a]'
                          : 'bg-[#ffb178]/20 border border-[#ffb178]/40 text-[#ffb178]'
                      }`}
                    >
                      {isBgmi ? <Crosshair size={24} /> : <Flame size={24} />}
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase ${
                            isBgmi ? 'bg-[#c2d58a]/20 text-[#c2d58a]' : 'bg-[#ffb178]/20 text-[#ffb178]'
                          }`}
                        >
                          {tourn?.game || 'ESPORTS'}
                        </span>
                        <span className="text-xs text-[#858a94]">•</span>
                        <span className="text-xs text-[#b2b6bd]">{tourn?.matchType} • {tourn?.map}</span>
                        <span className="text-xs text-[#858a94]">•</span>
                        <span className="text-xs font-mono-numbers text-[#f28b4b]">
                          {matchDate.toLocaleDateString([], { month: 'short', day: 'numeric' })},{' '}
                          {matchDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <h3
                        onClick={() => tourn && onSelectTournament(tourn)}
                        className="text-base sm:text-lg font-bold text-white hover:text-[#f28b4b] transition-colors cursor-pointer"
                      >
                        {tourn?.title || 'Custom Room Tournament'}
                      </h3>

                      {/* Registration Metadata Bar */}
                      <div className="flex flex-wrap items-center gap-4 text-xs text-[#858a94] pt-1">
                        <div className="flex items-center gap-1">
                          <span className="eyebrow-10 text-[#858a94]">Reg ID:</span>
                          <span className="font-mono-numbers text-white font-semibold">
                            {reg.registrationId}
                          </span>
                          <button
                            onClick={() => handleCopy(reg.registrationId)}
                            className="p-0.5 hover:text-white"
                            title="Copy ID"
                          >
                            {copiedId === reg.registrationId ? <Check size={12} className="text-[#c2d58a]" /> : <Copy size={12} />}
                          </button>
                        </div>

                        <div>
                          <span className="eyebrow-10 text-[#858a94]">Slot:</span>{' '}
                          <span className="font-mono-numbers font-bold text-[#f28b4b]">
                            #{reg.slotNumber}
                          </span>
                        </div>

                        <div>
                          <span className="eyebrow-10 text-[#858a94]">Handle:</span>{' '}
                          <span className="text-white font-medium">{reg.inGameUsername}</span>
                        </div>

                        <div>
                          <span className="eyebrow-10 text-[#858a94]">UID:</span>{' '}
                          <span className="font-mono-numbers text-white font-medium">{reg.gameUid}</span>
                        </div>

                        <div>
                          <span className="eyebrow-10 text-[#858a94]">Paid:</span>{' '}
                          <span className="font-mono-numbers text-[#c2d58a] font-semibold">
                            {reg.finalAmountPaid === 0 ? 'FREE' : `₹${reg.finalAmountPaid}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Action: Room Credentials Unlock & Links */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-white/5">
                    {/* View Tournament Details Button */}
                    <button
                      onClick={() => tourn && onSelectTournament(tourn)}
                      className="px-3.5 py-2 rounded-md bg-[#181818] hover:bg-[#222222] border border-white/10 text-[#b2b6bd] hover:text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink size={13} />
                      <span>Details & Rules</span>
                    </button>

                    {/* Room Credentials CTA */}
                    <button
                      onClick={() => tourn && onViewRoom(tourn)}
                      className="px-4 py-2.5 rounded-md bg-[#f28b4b] hover:bg-[#f59e6c] text-black font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
                    >
                      <KeyRound size={15} />
                      <span>Access Room Details</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
