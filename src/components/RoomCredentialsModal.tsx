import React, { useEffect, useState } from 'react';
import type { Tournament, RoomCredentialResponse } from '../types';
import { api } from '../api';
import {
  X,
  KeyRound,
  Lock,
  Unlock,
  Copy,
  Check,
  Clock,
  ShieldAlert,
  AlertTriangle,
  RefreshCw,
  Crosshair,
  Flame,
  Info,
} from 'lucide-react';

interface RoomCredentialsModalProps {
  tournament: Tournament | null;
  onClose: () => void;
}

export const RoomCredentialsModal: React.FC<RoomCredentialsModalProps> = ({
  tournament,
  onClose,
}) => {
  const [data, setData] = useState<RoomCredentialResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedRoom, setCopiedRoom] = useState(false);
  const [copiedPass, setCopiedPass] = useState(false);
  const [countdown, setCountdown] = useState<number>(0);

  const fetchCredentials = () => {
    if (!tournament) return;
    setLoading(true);
    api.getRoomCredentials(tournament.id)
      .then(res => {
        setData(res);
        if (res.secondsRemaining) {
          setCountdown(res.secondsRemaining);
        }
        setError(null);
      })
      .catch(err => {
        setError(err.message || 'Failed to fetch room credentials');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCredentials();
  }, [tournament]);

  // Live countdown timer
  useEffect(() => {
    if (countdown <= 0) return;
    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          // Auto refresh once countdown hits zero!
          fetchCredentials();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [countdown]);

  if (!tournament) return null;

  const isBgmi = tournament.game === 'BGMI';

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${s < 10 ? '0' : ''}${s}s`;
  };

  const copyRoomId = () => {
    if (!data?.roomId) return;
    navigator.clipboard.writeText(data.roomId);
    setCopiedRoom(true);
    setTimeout(() => setCopiedRoom(false), 2000);
  };

  const copyPassword = () => {
    if (!data?.roomPassword) return;
    navigator.clipboard.writeText(data.roomPassword);
    setCopiedPass(true);
    setTimeout(() => setCopiedPass(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg bg-[#111111] border border-white/10 rounded-xl overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#0c0c0c]">
          <div className="flex items-center gap-2">
            <KeyRound className="text-[#f28b4b]" size={16} />
            <span className="eyebrow-10 text-[#f28b4b]">CUSTOM ROOM CREDENTIALS</span>
          </div>
          <button
            onClick={onClose}
            className="text-[#b2b6bd] hover:text-white p-1 rounded-md transition-colors"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto">
          {/* Tournament Overview Banner */}
          <div className="p-3.5 bg-[#181818] border border-white/10 rounded-lg mb-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-md flex items-center justify-center font-bold text-xs ${
                  isBgmi ? 'bg-[#c2d58a]/20 text-[#c2d58a]' : 'bg-[#ffb178]/20 text-[#ffb178]'
                }`}
              >
                {isBgmi ? <Crosshair size={18} /> : <Flame size={18} />}
              </div>
              <div>
                <h4 className="font-bold text-sm text-white line-clamp-1">{tournament.title}</h4>
                <div className="text-xs text-[#858a94]">
                  {tournament.game} • {tournament.map} • {tournament.matchType}
                </div>
              </div>
            </div>

            {data?.slotNumber && (
              <div className="text-right shrink-0">
                <span className="eyebrow-10 text-[#858a94] block">Your Slot</span>
                <div className="text-base font-black text-[#f28b4b] font-mono-numbers">
                  #{data.slotNumber}
                </div>
              </div>
            )}
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-[#656a76] flex flex-col items-center gap-2">
              <RefreshCw size={24} className="animate-spin text-amber-400" />
              <span>Verifying tournament credentials authorization...</span>
            </div>
          ) : error ? (
            <div className="p-4 bg-red-950/40 border border-red-500/30 rounded-lg text-red-300 text-xs flex items-start gap-2.5">
              <ShieldAlert size={18} className="shrink-0 text-red-400 mt-0.5" />
              <div>
                <strong className="block text-sm mb-1 font-semibold">Access Prohibited</strong>
                <p className="leading-relaxed">{error}</p>
              </div>
            </div>
          ) : !data?.hasRoomCredentials ? (
            <div className="py-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-[#171b22] border border-white/10 flex items-center justify-center mx-auto text-[#656a76]">
                <Clock size={24} />
              </div>
              <h4 className="font-semibold text-white text-sm">Room Details Not Configured Yet</h4>
              <p className="text-xs text-[#b2b6bd] max-w-xs mx-auto">
                The tournament organizer has not set the Room ID and Password yet. You will receive an in-app notification when they are ready.
              </p>
            </div>
          ) : !data.isReleased ? (
            /* LOCKED CREDENTIALS STATE WITH LIVE COUNTDOWN */
            <div className="py-4 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#f28b4b]/10 border border-[#f28b4b]/30 flex items-center justify-center mx-auto text-[#f28b4b] animate-pulse">
                <Lock size={26} />
              </div>

              <div>
                <h4 className="font-bold text-base text-white">Room Details Scheduled</h4>
                <p className="text-xs text-[#b2b6bd] mt-1 max-w-sm mx-auto">
                  {data.reason || 'Room credentials unlock automatically 20 minutes before match kickoff.'}
                </p>
              </div>

              {countdown > 0 && (
                <div className="p-4 bg-[#181818] border border-[#f28b4b]/30 rounded-xl inline-block px-8">
                  <div className="eyebrow-10 text-[#858a94] mb-1">
                    Credentials Unlock In
                  </div>
                  <div className="text-3xl font-black font-mono-numbers text-[#f28b4b]">
                    {formatSeconds(countdown)}
                  </div>
                </div>
              )}

              <div className="p-3.5 bg-[#181818] border border-white/5 rounded-lg text-left text-xs text-[#b2b6bd] space-y-1.5">
                <div className="flex items-center gap-2 text-white font-semibold">
                  <Info size={14} className="text-[#f28b4b]" />
                  <span>Important Match Instructions:</span>
                </div>
                <p>• Make sure your game is updated to the latest version.</p>
                <p>• Once unlocked, enter the custom room immediately and sit in <strong>Slot #{data.slotNumber || 'Your Registered Slot'}</strong>.</p>
                <p>• Unauthorized spectators or wrong slots will be kicked by the admin.</p>
              </div>
            </div>
          ) : (
            /* RELEASED CREDENTIALS STATE (UNLOCKED) */
            <div className="space-y-4">
              <div className="p-3 bg-[#c2d58a]/15 border border-[#c2d58a]/30 rounded-lg flex items-center gap-2 text-xs text-[#c2d58a]">
                <Unlock size={16} className="shrink-0" />
                <span>Room is now open! Copy credentials and join immediately.</span>
              </div>

              {/* Room ID Box */}
              <div className="p-4 bg-[#181818] border border-white/10 rounded-xl flex items-center justify-between">
                <div>
                  <div className="eyebrow-10 text-[#858a94]">Custom Room ID</div>
                  <div className="text-2xl font-black font-mono-numbers text-white tracking-wider mt-0.5">
                    {data.roomId}
                  </div>
                </div>
                <button
                  onClick={copyRoomId}
                  className="px-3.5 py-2 rounded-md bg-white hover:bg-neutral-200 text-black font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedRoom ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                  <span>{copiedRoom ? 'Copied!' : 'Copy Room ID'}</span>
                </button>
              </div>

              {/* Room Password Box */}
              <div className="p-4 bg-[#181818] border border-white/10 rounded-xl flex items-center justify-between">
                <div>
                  <div className="eyebrow-10 text-[#858a94]">Room Password</div>
                  <div className="text-2xl font-black font-mono-numbers text-[#f28b4b] tracking-wider mt-0.5">
                    {data.roomPassword}
                  </div>
                </div>
                <button
                  onClick={copyPassword}
                  className="px-3.5 py-2 rounded-md bg-[#f28b4b] hover:bg-[#f59e6c] text-black font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedPass ? <Check size={14} className="text-black" /> : <Copy size={14} />}
                  <span>{copiedPass ? 'Copied!' : 'Copy Password'}</span>
                </button>
              </div>

              {/* Release Notes */}
              {data.releaseNotes && (
                <div className="p-3 bg-[#181818] border border-white/5 rounded-lg text-xs text-[#b2b6bd]">
                  <strong className="text-white block mb-1">Organizer Notice:</strong>
                  {data.releaseNotes}
                </div>
              )}

              {/* Rules Reminder */}
              <div className="p-3.5 bg-[#f28b4b]/10 border border-[#f28b4b]/20 rounded-lg text-xs text-[#ffb178] flex items-start gap-2">
                <AlertTriangle size={16} className="shrink-0 text-[#f28b4b] mt-0.5" />
                <span>
                  Please occupy only <strong>Slot #{data.slotNumber || 1}</strong> inside the game custom room. Players sitting in unregistered slots will be auto-kicked.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 bg-[#0c0c0c] flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-[#181818] hover:bg-[#222222] text-white text-xs font-semibold rounded-md border border-white/10 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
