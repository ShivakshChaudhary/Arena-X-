import React, { useEffect, useState } from 'react';
import type { Tournament, TournamentRegistration, TournamentResult } from '../types';
import { api } from '../api';
import {
  X,
  Trophy,
  Users,
  MapPin,
  Calendar,
  Clock,
  Crosshair,
  Flame,
  ShieldAlert,
  CheckCircle2,
  KeyRound,
  ArrowRight,
  ListOrdered,
  Award,
  Zap,
} from 'lucide-react';

interface TournamentDetailsModalProps {
  tournament: Tournament | null;
  onClose: () => void;
  onJoin: (tournament: Tournament) => void;
  onViewRoom: (tournament: Tournament) => void;
}

export const TournamentDetailsModal: React.FC<TournamentDetailsModalProps> = ({
  tournament,
  onClose,
  onJoin,
  onViewRoom,
}) => {
  const [details, setDetails] = useState<{
    participants: { registrationId: string; inGameUsername: string; slotNumber: number; registeredAt: string }[];
    result: TournamentResult | null;
    isUserRegistered: boolean;
    userRegistration: TournamentRegistration | null;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<'overview' | 'rules' | 'participants' | 'results'>('overview');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!tournament) return;
    setLoading(true);
    api.getTournament(tournament.id)
      .then(res => {
        setDetails({
          participants: res.participants,
          result: res.result,
          isUserRegistered: res.isUserRegistered,
          userRegistration: res.userRegistration,
        });
        if (tournament.status === 'Completed' && res.result) {
          setActiveTab('results');
        } else {
          setActiveTab('overview');
        }
      })
      .catch(err => console.error('Failed to load tournament details:', err))
      .finally(() => setLoading(false));
  }, [tournament]);

  if (!tournament) return null;

  const isBgmi = tournament.game === 'BGMI';
  const isFull = tournament.registeredCount >= tournament.maxSlots;
  const isRegistered = details?.isUserRegistered;
  const canJoin = tournament.status === 'Registration Open' && !isFull && !isRegistered;

  const matchDate = new Date(tournament.matchDateTime);
  const formattedDate = matchDate.toLocaleDateString('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const formattedTime = matchDate.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl max-h-[92vh] bg-[#111111] border border-white/10 rounded-xl overflow-hidden shadow-2xl flex flex-col">
        {/* Banner header */}
        <div className="relative h-48 sm:h-56 w-full shrink-0 overflow-hidden bg-black">
          <img
            src={tournament.bannerImage}
            alt={tournament.title}
            className="w-full h-full object-cover opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/50 to-transparent" />

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-md bg-black/60 hover:bg-black/90 border border-white/20 text-white flex items-center justify-center transition-colors"
            aria-label="Close"
          >
            <X size={18} />
          </button>

          {/* Badges */}
          <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-md text-xs font-black tracking-wider uppercase flex items-center gap-1 backdrop-blur-md ${
                isBgmi
                  ? 'bg-[#c2d58a]/20 text-[#c2d58a] border border-[#c2d58a]/40'
                  : 'bg-[#ffb178]/20 text-[#ffb178] border border-[#ffb178]/40'
              }`}
            >
              {isBgmi ? <Crosshair size={13} /> : <Flame size={13} />}
              {tournament.game}
            </span>

            <span className="px-2.5 py-1 rounded-md bg-black/70 text-white border border-white/10 text-xs font-semibold backdrop-blur-md">
              {tournament.matchType} • {tournament.map}
            </span>
          </div>

          {/* Bottom Title on Banner */}
          <div className="absolute bottom-3 left-4 right-4">
            <h2 className="text-xl sm:text-2xl font-black text-white leading-tight">
              {tournament.title}
            </h2>
            <div className="flex items-center gap-3 text-xs text-[#b2b6bd] mt-1">
              <span>Organized by <strong className="text-white">{tournament.organizer}</strong></span>
              <span>•</span>
              <span className="flex items-center gap-1 font-mono-numbers text-[#f28b4b]">
                <Calendar size={13} /> {formattedDate}, {formattedTime}
              </span>
            </div>
          </div>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="flex border-b border-white/10 bg-[#0c0c0c] px-4 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-3.5 border-b-2 transition-colors ${
              activeTab === 'overview'
                ? 'border-[#f28b4b] text-white bg-[#181818]'
                : 'border-transparent text-[#858a94] hover:text-white'
            }`}
          >
            Overview & Prizes
          </button>
          <button
            onClick={() => setActiveTab('rules')}
            className={`py-3 px-3.5 border-b-2 transition-colors ${
              activeTab === 'rules'
                ? 'border-[#f28b4b] text-white bg-[#181818]'
                : 'border-transparent text-[#858a94] hover:text-white'
            }`}
          >
            Rules & Format
          </button>
          <button
            onClick={() => setActiveTab('participants')}
            className={`py-3 px-3.5 border-b-2 transition-colors ${
              activeTab === 'participants'
                ? 'border-[#f28b4b] text-white bg-[#181818]'
                : 'border-transparent text-[#858a94] hover:text-white'
            }`}
          >
            Participants ({details?.participants.length || tournament.registeredCount})
          </button>
          {tournament.status === 'Completed' && (
            <button
              onClick={() => setActiveTab('results')}
              className={`py-3 px-3.5 border-b-2 transition-colors ${
                activeTab === 'results'
                  ? 'border-purple-500 text-purple-300 bg-purple-950/30'
                  : 'border-transparent text-purple-400 hover:text-purple-300'
              }`}
            >
              🏆 Official Results
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {/* 1. OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <>
              {/* Registration notice banner if user is registered */}
              {isRegistered && (
                <div className="p-3.5 bg-[#c2d58a]/15 border border-[#c2d58a]/30 rounded-lg flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-[#c2d58a] font-semibold">
                    <CheckCircle2 size={16} className="shrink-0" />
                    <span>You are registered for this match! (Slot #{details?.userRegistration?.slotNumber})</span>
                  </div>
                  <button
                    onClick={() => { onClose(); onViewRoom(tournament); }}
                    className="px-3 py-1.5 bg-[#c2d58a] hover:bg-[#d4e69d] text-black font-bold rounded-md shrink-0 flex items-center gap-1 cursor-pointer"
                  >
                    <KeyRound size={13} />
                    View Room
                  </button>
                </div>
              )}

              {/* Description */}
              <p className="text-xs text-[#b2b6bd] leading-relaxed">
                {tournament.description}
              </p>

              {/* Prize Breakdown Grid */}
              <div>
                <div className="flex items-center gap-2 mb-2.5">
                  <Trophy size={16} className="text-[#f28b4b]" />
                  <span className="eyebrow-10 text-[#f28b4b]">PRIZE POOL DISTRIBUTION (₹{tournament.prizePool})</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 bg-[#181818] border border-[#f28b4b]/30 rounded-lg text-center">
                    <div className="eyebrow-10 text-[#f28b4b]">1st Place</div>
                    <div className="text-lg font-black text-white font-mono-numbers mt-0.5">₹{tournament.firstPrize}</div>
                    <div className="text-[10px] text-[#858a94]">Champion Trophy</div>
                  </div>
                  <div className="p-3 bg-[#181818] border border-white/10 rounded-lg text-center">
                    <div className="eyebrow-10 text-white/70">2nd Place</div>
                    <div className="text-lg font-black text-white font-mono-numbers mt-0.5">
                      ₹{tournament.prizeDistribution.find(p => p.position === 2)?.reward || Math.round(tournament.prizePool * 0.3)}
                    </div>
                    <div className="text-[10px] text-[#858a94]">Runner Up</div>
                  </div>
                  <div className="p-3 bg-[#181818] border border-white/10 rounded-lg text-center">
                    <div className="eyebrow-10 text-amber-700">3rd Place</div>
                    <div className="text-lg font-black text-white font-mono-numbers mt-0.5">
                      ₹{tournament.prizeDistribution.find(p => p.position === 3)?.reward || Math.round(tournament.prizePool * 0.2)}
                    </div>
                    <div className="text-[10px] text-[#858a94]">Bronze</div>
                  </div>
                  <div className="p-3 bg-[#181818] border border-[#c2d58a]/30 rounded-lg text-center">
                    <div className="eyebrow-10 text-[#c2d58a]">Per-Kill Bounty</div>
                    <div className="text-lg font-black text-[#c2d58a] font-mono-numbers mt-0.5">₹{tournament.perKillReward}</div>
                    <div className="text-[10px] text-[#858a94]">Per Enemy Elim</div>
                  </div>
                </div>
              </div>

              {/* Tournament Specs */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 bg-[#181818] border border-white/10 rounded-lg text-xs">
                <div>
                  <span className="eyebrow-10 text-[#858a94] block">Game Mode</span>
                  <div className="font-semibold text-white mt-0.5">{tournament.matchType} Match</div>
                </div>
                <div>
                  <span className="eyebrow-10 text-[#858a94] block">Battleground Map</span>
                  <div className="font-semibold text-white mt-0.5">{tournament.map}</div>
                </div>
                <div>
                  <span className="eyebrow-10 text-[#858a94] block">Registered Slots</span>
                  <div className="font-semibold text-white mt-0.5 font-mono-numbers">
                    {tournament.registeredCount} / {tournament.maxSlots} Players
                  </div>
                </div>
                <div>
                  <span className="text-[#656a76]">Registration Fee</span>
                  <div className="font-semibold text-white mt-0.5 font-mono-numbers">
                    {tournament.entryFee === 0 ? 'FREE' : `₹${tournament.entryFee}`}
                  </div>
                </div>
                <div>
                  <span className="text-[#656a76]">Match Kickoff</span>
                  <div className="font-semibold text-white mt-0.5 font-mono-numbers">{formattedTime}</div>
                </div>
                <div>
                  <span className="text-[#656a76]">Room Credential Release</span>
                  <div className="font-semibold text-amber-400 mt-0.5">20 min prior</div>
                </div>
              </div>
            </>
          )}

          {/* 2. RULES TAB */}
          {activeTab === 'rules' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <ShieldAlert size={16} className="text-amber-400" />
                <span className="eyebrow">TOURNAMENT RULES & ELIGIBILITY</span>
              </div>
              <ul className="space-y-2.5 text-xs text-[#b2b6bd]">
                {tournament.rules.map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 p-2.5 bg-[#171b22] border border-white/5 rounded-md">
                    <span className="w-5 h-5 rounded-full bg-[#202530] text-amber-400 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 3. PARTICIPANTS TAB */}
          {activeTab === 'participants' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="eyebrow">CONFIRMED PLAYERS ({details?.participants.length || 0})</span>
                <span className="text-xs text-[#656a76] font-mono-numbers">
                  {tournament.maxSlots - tournament.registeredCount} slots remaining
                </span>
              </div>

              {details?.participants.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#656a76]">
                  No players registered yet. Be the first to join!
                </div>
              ) : (
                <div className="divide-y divide-white/5 border border-white/5 rounded-lg overflow-hidden bg-[#141820]">
                  {details?.participants.map(p => (
                    <div key={p.registrationId} className="flex items-center justify-between p-3 text-xs">
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded bg-[#1c222c] border border-white/10 text-white font-mono-numbers font-bold flex items-center justify-center text-xs">
                          #{p.slotNumber}
                        </span>
                        <div>
                          <div className="font-semibold text-white">{p.inGameUsername}</div>
                          <div className="text-[10px] text-[#656a76] font-mono-numbers">{p.registrationId}</div>
                        </div>
                      </div>
                      <span className="text-[11px] text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/20">
                        Slot Confirmed
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. RESULTS TAB (IF COMPLETED) */}
          {activeTab === 'results' && details?.result && (
            <div className="space-y-4">
              <div className="p-4 bg-gradient-to-r from-purple-950/40 to-amber-950/40 border border-purple-500/30 rounded-xl flex items-center justify-between">
                <div>
                  <div className="eyebrow text-purple-300">TOURNAMENT CHAMPION</div>
                  <div className="text-xl font-black text-white flex items-center gap-2 mt-0.5">
                    <Trophy className="text-amber-400" size={20} />
                    <span>{details.result.winnerName}</span>
                  </div>
                  <div className="text-xs text-[#b2b6bd] mt-1 font-mono-numbers">
                    Character UID: {details.result.winnerUid}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-[#b2b6bd] uppercase">Total Prize Won</div>
                  <div className="text-2xl font-black text-emerald-400 font-mono-numbers">
                    ₹{details.result.standings[0]?.totalReward || 0}
                  </div>
                </div>
              </div>

              <div>
                <span className="eyebrow mb-2 block">FINAL STANDINGS & REWARD PAYOUTS</span>
                <div className="divide-y divide-white/5 border border-white/5 rounded-lg overflow-hidden bg-[#141820] text-xs">
                  <div className="grid grid-cols-12 p-2.5 bg-[#0e1116] font-semibold text-[#656a76] text-[11px] uppercase">
                    <div className="col-span-2">Pos</div>
                    <div className="col-span-4">Player / UID</div>
                    <div className="col-span-2 text-center">Kills</div>
                    <div className="col-span-2 text-right">Kill Bounty</div>
                    <div className="col-span-2 text-right">Total Won</div>
                  </div>

                  {details.result.standings.map(s => (
                    <div key={s.position} className="grid grid-cols-12 p-3 items-center hover:bg-[#1a1f28]">
                      <div className="col-span-2 font-bold flex items-center gap-1.5">
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                          s.position === 1 ? 'bg-amber-400 text-black font-black' :
                          s.position === 2 ? 'bg-zinc-300 text-black font-bold' :
                          s.position === 3 ? 'bg-amber-700 text-white font-bold' :
                          'bg-[#202530] text-[#b2b6bd]'
                        }`}>
                          {s.position}
                        </span>
                      </div>
                      <div className="col-span-4">
                        <div className="font-semibold text-white">{s.playerName}</div>
                        <div className="text-[10px] text-[#656a76] font-mono-numbers">{s.gameUid}</div>
                      </div>
                      <div className="col-span-2 text-center font-mono-numbers font-bold text-white">
                        {s.kills}
                      </div>
                      <div className="col-span-2 text-right font-mono-numbers text-emerald-400">
                        ₹{s.killReward}
                      </div>
                      <div className="col-span-2 text-right font-mono-numbers font-bold text-white">
                        ₹{s.totalReward}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-white/10 bg-[#0c0c0c] flex items-center justify-between gap-4">
          <div>
            <div className="eyebrow-10 text-[#858a94]">Entry Fee</div>
            <div className="text-xl font-black text-white font-mono-numbers">
              {tournament.entryFee === 0 ? <span className="text-[#c2d58a]">FREE</span> : `₹${tournament.entryFee}`}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-md bg-[#181818] hover:bg-[#222222] text-[#b2b6bd] border border-white/10 text-xs font-semibold transition-colors"
            >
              Close
            </button>

            {isRegistered ? (
              <button
                onClick={() => { onClose(); onViewRoom(tournament); }}
                className="px-5 py-2.5 rounded-md bg-[#c2d58a] hover:bg-[#d4e69d] text-black font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer shadow-md"
              >
                <KeyRound size={15} />
                Access Room Credentials
              </button>
            ) : canJoin ? (
              <button
                onClick={() => { onClose(); onJoin(tournament); }}
                className="px-6 py-2.5 rounded-md text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-lg bg-[#f28b4b] hover:bg-[#f59e6c] text-black"
              >
                <span>Join Tournament Now</span>
                <ArrowRight size={15} />
              </button>
            ) : (
              <button
                disabled
                className="px-5 py-2.5 rounded-md bg-[#181818] border border-white/10 text-[#858a94] text-xs font-semibold cursor-not-allowed"
              >
                {tournament.status === 'Completed' ? 'Tournament Concluded' : isFull ? 'Slots Full' : 'Registration Closed'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
