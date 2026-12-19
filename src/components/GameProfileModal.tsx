import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import { X, Check, Gamepad2, Crosshair, Flame, ShieldAlert } from 'lucide-react';

export const GameProfileModal: React.FC = () => {
  const { gameProfileModalOpen, setGameProfileModal, gameProfiles, refreshMe } = useAuth();
  const [selectedGame, setSelectedGame] = useState<'BGMI' | 'FreeFire'>('BGMI');
  const [gameUid, setGameUid] = useState('');
  const [inGameUsername, setInGameUsername] = useState('');
  const [rank, setRank] = useState('Ace');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Pre-fill if exists for selected game
  React.useEffect(() => {
    const existing = gameProfiles.find(gp => gp.game === selectedGame);
    if (existing) {
      setGameUid(existing.gameUid);
      setInGameUsername(existing.inGameUsername);
      if (existing.rank) setRank(existing.rank);
    } else {
      setGameUid('');
      setInGameUsername('');
    }
    setError(null);
    setSuccess(null);
  }, [selectedGame, gameProfiles]);

  if (!gameProfileModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameUid.trim() || !inGameUsername.trim()) {
      setError('Please fill in both Game UID and In-game username');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await api.saveGameProfile({
        game: selectedGame,
        gameUid: gameUid.trim(),
        inGameUsername: inGameUsername.trim(),
        rank: rank.trim(),
      });
      setSuccess(`${selectedGame} game profile saved successfully!`);
      await refreshMe();
      setTimeout(() => {
        setSuccess(null);
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to save game profile');
    } finally {
      setIsSubmitting(false);
    }
  };

  const bgmiProfile = gameProfiles.find(gp => gp.game === 'BGMI');
  const ffProfile = gameProfiles.find(gp => gp.game === 'FreeFire');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg bg-[#101318] border border-white/10 rounded-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#0b0e12]">
          <div className="flex items-center gap-2">
            <Gamepad2 className="text-amber-400" size={18} />
            <span className="eyebrow">ESPORTS GAME IDENTITIES</span>
          </div>
          <button
            onClick={() => setGameProfileModal(false)}
            className="text-[#b2b6bd] hover:text-white p-1 rounded-md"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm text-[#b2b6bd] mb-5">
            Configure your official player handles for BGMI and Free Fire. These UIDs and handles will be used by tournament organizers to verify room slots and assign match rewards.
          </p>

          {/* Game Selection Buttons */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              type="button"
              onClick={() => setSelectedGame('BGMI')}
              className={`p-3.5 rounded-lg border text-left transition-all flex items-center gap-3 ${
                selectedGame === 'BGMI'
                  ? 'bg-amber-950/30 border-amber-500 text-white shadow-[0_0_15px_rgba(245,158,11,0.15)]'
                  : 'bg-[#171b22] border-white/10 text-[#b2b6bd] hover:border-white/20'
              }`}
            >
              <div className="w-10 h-10 rounded-md bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                <Crosshair size={22} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm flex items-center gap-1.5">
                  BGMI
                  {bgmiProfile && <Check size={14} className="text-amber-400" />}
                </div>
                <div className="text-xs text-[#656a76] truncate">
                  {bgmiProfile ? bgmiProfile.inGameUsername : 'Not configured'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectedGame('FreeFire')}
              className={`p-3.5 rounded-lg border text-left transition-all flex items-center gap-3 ${
                selectedGame === 'FreeFire'
                  ? 'bg-orange-950/30 border-orange-500 text-white shadow-[0_0_15px_rgba(249,115,22,0.15)]'
                  : 'bg-[#171b22] border-white/10 text-[#b2b6bd] hover:border-white/20'
              }`}
            >
              <div className="w-10 h-10 rounded-md bg-orange-500/20 text-orange-400 flex items-center justify-center shrink-0">
                <Flame size={22} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm flex items-center gap-1.5">
                  Free Fire
                  {ffProfile && <Check size={14} className="text-orange-400" />}
                </div>
                <div className="text-xs text-[#656a76] truncate">
                  {ffProfile ? ffProfile.inGameUsername : 'Not configured'}
                </div>
              </div>
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-950/40 border border-red-500/30 rounded-md text-red-300 text-xs flex items-center gap-2">
              <ShieldAlert size={15} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-md text-emerald-300 text-xs flex items-center gap-2">
              <Check size={15} />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#b2b6bd] mb-1">
                {selectedGame} Game UID / Character ID
              </label>
              <input
                type="text"
                required
                value={gameUid}
                onChange={e => setGameUid(e.target.value)}
                placeholder={selectedGame === 'BGMI' ? 'e.g. 5829104821' : 'e.g. 918237461'}
                className="w-full bg-[#171b22] border border-white/10 rounded-md px-3.5 py-2.5 text-sm text-white placeholder-[#656a76] focus:outline-none focus:border-amber-500 font-mono-numbers"
              />
              <span className="text-[11px] text-[#656a76]">Found in your in-game profile banner.</span>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#b2b6bd] mb-1">
                In-Game Username (IGN)
              </label>
              <input
                type="text"
                required
                value={inGameUsername}
                onChange={e => setInGameUsername(e.target.value)}
                placeholder={selectedGame === 'BGMI' ? 'e.g. ⚡ViperX' : 'e.g. 🔥ShadowHunter'}
                className="w-full bg-[#171b22] border border-white/10 rounded-md px-3.5 py-2.5 text-sm text-white placeholder-[#656a76] focus:outline-none focus:border-amber-500"
              />
              <span className="text-[11px] text-[#656a76]">Must match your exact in-game gamer tag.</span>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#b2b6bd] mb-1">
                Current Tier / Rank (Optional)
              </label>
              <select
                value={rank}
                onChange={e => setRank(e.target.value)}
                className="w-full bg-[#171b22] border border-white/10 rounded-md px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
              >
                {selectedGame === 'BGMI' ? (
                  <>
                    <option value="Conqueror">Conqueror</option>
                    <option value="Ace Dominator">Ace Dominator</option>
                    <option value="Ace Master">Ace Master</option>
                    <option value="Ace">Ace</option>
                    <option value="Crown">Crown</option>
                    <option value="Diamond">Diamond</option>
                  </>
                ) : (
                  <>
                    <option value="Grandmaster">Grandmaster</option>
                    <option value="Master">Master</option>
                    <option value="Heroic">Heroic</option>
                    <option value="Diamond">Diamond</option>
                    <option value="Platinum">Platinum</option>
                  </>
                )}
              </select>
            </div>

            <div className="flex gap-3 pt-3">
              <button
                type="button"
                onClick={() => setGameProfileModal(false)}
                className="flex-1 bg-[#171b22] hover:bg-[#202530] text-[#b2b6bd] font-semibold py-2.5 rounded-md text-sm transition-colors"
              >
                Done
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className={`flex-1 font-semibold py-2.5 rounded-md text-sm transition-colors text-black ${
                  selectedGame === 'BGMI'
                    ? 'bg-amber-500 hover:bg-amber-400'
                    : 'bg-orange-500 hover:bg-orange-400 text-white'
                }`}
              >
                {isSubmitting ? 'Saving...' : `Save ${selectedGame} Profile`}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
