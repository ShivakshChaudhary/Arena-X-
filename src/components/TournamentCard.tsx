import React, { useState } from 'react';
import type { Tournament } from '../types';
import {
  Info,
  ChevronDown,
  ChevronUp,
  MapPin,
  Calendar,
  Clock,
  Users,
  ShieldCheck,
  KeyRound,
  ArrowRight,
} from 'lucide-react';

interface TournamentCardProps {
  tournament: Tournament;
  isRegistered?: boolean;
  onSelect: (tournament: Tournament) => void;
  onJoin: (tournament: Tournament) => void;
  onViewRoom?: (tournament: Tournament) => void;
}

export const TournamentCard: React.FC<TournamentCardProps> = ({
  tournament,
  isRegistered,
  onSelect,
  onJoin,
  onViewRoom,
}) => {
  const [isInfoExpanded, setIsInfoExpanded] = useState(false);

  const isBgmi = tournament.game === 'BGMI';
  const isCompleted = tournament.status === 'Completed' || tournament.status === 'Cancelled';
  const isFull = tournament.registeredCount >= tournament.maxSlots;

  // Accents matching design specification
  const gameAccent = isBgmi ? '#c2d58a' : '#ffb178';
  const gameBorder = isBgmi ? 'border-[#c2d58a]/30' : 'border-[#ffb178]/30';

  const matchDate = new Date(tournament.matchDateTime);
  const formattedDate = matchDate.toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
  });
  const formattedTime = matchDate.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <article
      className="relative bg-[#111111] border border-white/10 rounded-lg overflow-hidden min-h-[270px] flex flex-col justify-between transition-all duration-200 hover:border-white/20 group"
      aria-labelledby={`tournament-title-${tournament.id}`}
    >
      {/* Background image with dark gradient overlay for text contrast */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <img
          src={tournament.bannerImage}
          alt=""
          className="w-full h-full object-cover opacity-20 filter saturate-50 group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/85 to-[#111111]/60" />
      </div>

      {/* Card Content Top */}
      <div className="relative z-10 p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Header row: Eyebrow + Game + Team Mode / Ended Badge */}
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span className="eyebrow-10 text-[#858a94]">TOURNAMENT</span>
              <span
                style={{ color: gameAccent }}
                className="text-[11px] font-bold tracking-wider uppercase font-mono"
              >
                {tournament.game === 'FreeFire' ? 'FREE FIRE' : 'BGMI'}
              </span>
            </div>

            {/* Status / Team Mode Badge */}
            <div>
              {isCompleted ? (
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#221515] border border-[#ff7b72]/30 text-[#ff7b72]">
                  Tournament ended
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#181818] border border-white/10 text-[#b2b6bd]">
                  {tournament.matchType} • {tournament.registeredCount}/{tournament.maxSlots} slots
                </span>
              )}
            </div>
          </div>

          {/* Tournament Title */}
          <h3
            id={`tournament-title-${tournament.id}`}
            onClick={() => onSelect(tournament)}
            className="text-lg font-semibold text-white tracking-tight cursor-pointer hover:text-[#f28b4b] transition-colors line-clamp-1 mb-4"
          >
            {tournament.title}
          </h3>

          {/* Three-Column Definition List: Winning prize, Entry fee, Per-kill prize */}
          <dl className="grid grid-cols-3 gap-2 py-3 px-3.5 bg-[#181818]/90 border border-white/10 rounded mb-4 text-center backdrop-blur-sm">
            <div className="border-r border-white/10">
              <dt className="text-[10px] text-[#858a94] uppercase tracking-wider font-medium">Winning prize</dt>
              <dd className="text-sm font-bold text-white font-mono-numbers mt-0.5">
                ₹{tournament.firstPrize || tournament.prizePool}
              </dd>
            </div>
            <div className="border-r border-white/10">
              <dt className="text-[10px] text-[#858a94] uppercase tracking-wider font-medium">Entry fee</dt>
              <dd className="text-sm font-bold text-white font-mono-numbers mt-0.5">
                {tournament.entryFee === 0 ? (
                  <span className="text-[#c2d58a]">FREE</span>
                ) : (
                  `₹${tournament.entryFee}`
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-[#858a94] uppercase tracking-wider font-medium">Per-kill prize</dt>
              <dd className="text-sm font-bold text-[#f28b4b] font-mono-numbers mt-0.5">
                ₹{tournament.perKillReward}
              </dd>
            </div>
          </dl>

          {/* Expandable Info Region (Toggled by Info button) */}
          {isInfoExpanded && (
            <div
              id={`details-${tournament.id}`}
              className="p-3 bg-[#181818] border border-white/10 rounded mb-4 text-xs space-y-2 animate-fadeIn"
            >
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-[#858a94]">Map:</span>{' '}
                  <span className="text-white font-medium">{tournament.map}</span>
                </div>
                <div>
                  <span className="text-[#858a94]">Team Mode:</span>{' '}
                  <span className="text-white font-medium">{tournament.matchType}</span>
                </div>
                <div>
                  <span className="text-[#858a94]">Match Start:</span>{' '}
                  <span className="text-white font-mono-numbers">{formattedDate}, {formattedTime}</span>
                </div>
                <div>
                  <span className="text-[#858a94]">Min Slots:</span>{' '}
                  <span className="text-white font-mono-numbers">{tournament.minSlots} teams</span>
                </div>
              </div>
              <div className="pt-1 border-t border-white/5 text-[11px] text-[#b2b6bd]">
                <span className="text-[#858a94]">Rules summary:</span> Room unlocked 20m before kickoff. Emulators barred.
              </div>
            </div>
          )}
        </div>

        {/* Organizer info near bottom of card */}
        <div className="pt-2 text-[11px] text-[#858a94] flex items-center justify-between">
          <span className="truncate max-w-[200px]">
            Organized by <span className="text-[#b2b6bd]">{tournament.organizer}</span>
          </span>
          <span className="font-mono-numbers text-[10px] text-[#858a94]">
            {formattedDate} • {formattedTime}
          </span>
        </div>
      </div>

      {/* Card Action Footer */}
      <div className="relative z-10 px-5 pb-5 pt-2 flex items-center justify-between gap-3 border-t border-white/5 bg-[#111111]/80">
        {/* Secondary Info Button */}
        <button
          type="button"
          onClick={() => setIsInfoExpanded(!isInfoExpanded)}
          aria-expanded={isInfoExpanded}
          aria-controls={`details-${tournament.id}`}
          className="px-3 py-2 rounded bg-[#181818] hover:bg-[#202020] border border-white/10 text-xs font-medium text-[#b2b6bd] hover:text-white transition-colors flex items-center gap-1.5"
        >
          <Info size={13} className="text-[#858a94]" />
          <span>Info</span>
          {isInfoExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>

        {/* Primary Action Button */}
        {isRegistered ? (
          <button
            type="button"
            onClick={() => (onViewRoom ? onViewRoom(tournament) : onSelect(tournament))}
            className="px-4 py-2 rounded bg-[#181818] hover:bg-[#222222] border border-[#f28b4b]/40 text-[#f28b4b] text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <KeyRound size={13} />
            <span>Room details</span>
          </button>
        ) : isCompleted ? (
          <button
            type="button"
            disabled
            className="px-4 py-2 rounded bg-[#181818] border border-white/5 text-[#858a94] text-xs font-medium cursor-not-allowed"
          >
            Tournament ended
          </button>
        ) : isFull ? (
          <button
            type="button"
            disabled
            className="px-4 py-2 rounded bg-[#181818] border border-white/5 text-[#858a94] text-xs font-medium cursor-not-allowed"
          >
            Slots full
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onJoin(tournament)}
            className="px-5 py-2 rounded bg-[#f28b4b] hover:bg-[#f59e6c] text-black text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <span>Join now</span>
            <ArrowRight size={13} />
          </button>
        )}
      </div>
    </article>
  );
};
