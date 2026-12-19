import React, { useState, useEffect } from 'react';
import type { Tournament, TournamentRegistration } from '../types';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import {
  X,
  Ticket,
  ShieldCheck,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  RefreshCw,
  KeyRound,
  Gamepad2,
  Copy,
  Check,
} from 'lucide-react';

interface CheckoutModalProps {
  tournament: Tournament | null;
  onClose: () => void;
  onSuccess: (reg: TournamentRegistration) => void;
  onViewRoom: (tournament: Tournament) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  tournament,
  onClose,
  onSuccess,
  onViewRoom,
}) => {
  const { user, gameProfiles, refreshMe } = useAuth();

  const [gameUid, setGameUid] = useState('');
  const [inGameUsername, setInGameUsername] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponData, setCouponData] = useState<{
    code: string;
    discountAmount: number;
    finalAmount: number;
    message: string;
  } | null>(null);


  const [isVerifyingCoupon, setIsVerifyingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedReg, setConfirmedReg] = useState<TournamentRegistration | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Prepopulate game UID & in-game username from user's saved game profile
  useEffect(() => {
    if (!tournament) return;
    const match = gameProfiles.find(
      gp => gp.game.toLowerCase() === tournament.game.toLowerCase()
    );
    if (match) {
      setGameUid(match.gameUid);
      setInGameUsername(match.inGameUsername);
    } else {
      setGameUid('');
      setInGameUsername('');
    }
    setCouponCode('');
    setCouponData(null);
    setCouponError(null);
    setCheckoutError(null);
    setConfirmedReg(null);
  }, [tournament, gameProfiles]);

  if (!tournament) return null;

  const originalFee = tournament.entryFee;
  const discountAmount = couponData ? couponData.discountAmount : 0;
  const finalPayable = couponData ? couponData.finalAmount : originalFee;

  const handleApplyCoupon = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!couponCode.trim()) return;

    setIsVerifyingCoupon(true);
    setCouponError(null);

    try {
      const res = await api.validateCoupon(tournament.id, couponCode.trim());
      setCouponData({
        code: res.code,
        discountAmount: res.discountAmount,
        finalAmount: res.finalAmount,
        message: res.message,
      });
    } catch (err: any) {
      setCouponError(err.message || 'Invalid coupon code');
      setCouponData(null);
    } finally {
      setIsVerifyingCoupon(false);
    }
  };



  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameUid.trim() || !inGameUsername.trim()) {
      setCheckoutError(`Please enter your ${tournament.game} Game UID and Character Name.`);
      return;
    }

    setIsSubmitting(true);
    setCheckoutError(null);

    try {
      const res = await api.registerForTournament(tournament.id, {
        gameUid: gameUid.trim(),
        inGameUsername: inGameUsername.trim(),
        couponCode: couponData ? couponData.code : undefined,
        paymentMethod: finalPayable === 0 ? 'coupon' : 'wallet',
      });

      setConfirmedReg(res.registration);
      await refreshMe();
      onSuccess(res.registration);
    } catch (err: any) {
      setCheckoutError(err.message || 'Registration failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyRegId = () => {
    if (!confirmedReg) return;
    navigator.clipboard.writeText(confirmedReg.registrationId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg bg-[#111111] border border-white/10 rounded-lg overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#111111]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#f28b4b]"></span>
            <span className="eyebrow-10 text-[#858a94]">
              {confirmedReg ? 'SLOT CONFIRMED' : 'TOURNAMENT CHECKOUT'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-[#858a94] hover:text-white p-1 rounded"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[85vh]">
          {/* SUCCESS SCREEN */}
          {confirmedReg ? (
            <div className="text-center space-y-5 py-2">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#181818] text-[#c2d58a] border border-[#c2d58a]/30">
                <CheckCircle2 size={36} />
              </div>

              <div>
                <h3 className="text-xl font-bold text-white">Registration Confirmed</h3>
                <p className="text-xs text-[#b2b6bd] mt-1">
                  You are registered for <strong className="text-white">{tournament.title}</strong>
                </p>
              </div>

              {/* Registration Card Receipt */}
              <div className="p-4 bg-[#181818] border border-white/10 rounded-lg text-left space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <span className="text-[10px] text-[#858a94] uppercase tracking-wider font-semibold">Registration ID</span>
                  <div className="flex items-center gap-1.5 font-mono-numbers font-bold text-[#f28b4b] text-sm">
                    <span>{confirmedReg.registrationId}</span>
                    <button
                      onClick={copyRegId}
                      className="p-1 hover:bg-[#222222] rounded text-[#858a94] hover:text-white"
                      title="Copy Registration ID"
                    >
                      {copiedId ? <Check size={14} className="text-[#c2d58a]" /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[#858a94]">Reserved Slot</span>
                    <div className="font-bold text-white text-base font-mono-numbers">
                      #{confirmedReg.slotNumber}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#858a94]">In-Game Handle</span>
                    <div className="font-bold text-white text-base truncate">
                      {confirmedReg.inGameUsername}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#858a94]">Game UID</span>
                    <div className="font-mono-numbers text-white font-semibold">
                      {confirmedReg.gameUid}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#858a94]">Entry Fee Paid</span>
                    <div className="font-mono-numbers text-[#c2d58a] font-bold">
                      {confirmedReg.finalAmountPaid === 0 ? 'FREE (₹0)' : `₹${confirmedReg.finalAmountPaid}`}
                    </div>
                  </div>
                </div>

                <div className="p-2.5 bg-[#14100c] border border-[#f28b4b]/20 rounded text-[11px] text-[#b2b6bd] flex items-start gap-2">
                  <KeyRound size={15} className="shrink-0 mt-0.5 text-[#f28b4b]" />
                  <span>
                    Room ID & Password will unlock in your <strong>Room Details</strong> 20 minutes before match kickoff.
                  </span>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={onClose}
                  className="flex-1 bg-[#181818] hover:bg-[#202020] text-[#b2b6bd] hover:text-white font-semibold py-2.5 rounded text-xs transition-colors"
                >
                  Back to Tournaments
                </button>
                <button
                  onClick={() => { onClose(); onViewRoom(tournament); }}
                  className="flex-1 bg-[#f28b4b] hover:bg-[#f59e6c] text-black font-bold py-2.5 rounded text-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <KeyRound size={14} />
                  <span>View Room Portal</span>
                </button>
              </div>
            </div>
          ) : (
            /* CHECKOUT FORM */
            <form onSubmit={handleCompleteRegistration} className="space-y-4">
              {/* Tournament Summary Card */}
              <div className="p-3.5 bg-[#181818] border border-white/10 rounded flex items-center justify-between">
                <div>
                  <span className="eyebrow-10 text-[#f28b4b]">
                    {tournament.game} • {tournament.matchType}
                  </span>
                  <h4 className="font-semibold text-sm text-white line-clamp-1">{tournament.title}</h4>
                  <span className="text-xs text-[#858a94]">Map: {tournament.map}</span>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] text-[#858a94] uppercase">Entry Fee</div>
                  <div className="text-base font-bold text-white font-mono-numbers">
                    ₹{tournament.entryFee}
                  </div>
                </div>
              </div>

              {checkoutError && (
                <div className="p-3 bg-[#181111] border border-[#ff7b72]/30 rounded text-[#ff7b72] text-xs flex items-center gap-2">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{checkoutError}</span>
                </div>
              )}

              {/* Game Profile Fields */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#b2b6bd] flex items-center gap-1">
                    <Gamepad2 size={13} className="text-[#f28b4b]" />
                    <span>Your {tournament.game} Credentials</span>
                  </label>
                  <span className="text-[11px] text-[#858a94]">Verified in room</span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-[#858a94] mb-1">Game UID</label>
                    <input
                      type="text"
                      required
                      value={gameUid}
                      onChange={e => setGameUid(e.target.value)}
                      placeholder={tournament.game === 'BGMI' ? '5829104821' : '918237461'}
                      className="w-full bg-[#181818] border border-white/10 rounded px-3 py-2 text-xs font-mono-numbers text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#858a94] mb-1">In-Game Username (IGN)</label>
                    <input
                      type="text"
                      required
                      value={inGameUsername}
                      onChange={e => setInGameUsername(e.target.value)}
                      placeholder={tournament.game === 'BGMI' ? '⚡ViperX' : '🔥ShadowHunter'}
                      className="w-full bg-[#181818] border border-white/10 rounded px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Coupon Code Section */}
              <div className="space-y-2 pt-2 border-t border-white/5">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#b2b6bd] flex items-center gap-1.5">
                  <Ticket size={13} className="text-[#f28b4b]" />
                  <span>Apply Coupon Code</span>
                </label>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={e => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="Enter Coupon (e.g. FREE100)"
                    className="flex-1 bg-[#181818] border border-white/10 rounded px-3 py-2 text-xs font-mono-numbers uppercase tracking-wider text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon()}
                    disabled={isVerifyingCoupon || !couponCode.trim()}
                    className="px-4 py-2 bg-white hover:bg-neutral-200 text-black font-semibold rounded text-xs transition-colors shrink-0 disabled:opacity-50"
                  >
                    {isVerifyingCoupon ? <RefreshCw size={14} className="animate-spin" /> : 'Apply'}
                  </button>
                </div>

                {couponError && (
                  <div className="text-[11px] text-[#ff7b72] flex items-center gap-1 mt-1">
                    <AlertCircle size={12} />
                    <span>{couponError}</span>
                  </div>
                )}

                {couponData && (
                  <div className="p-2.5 bg-[#141814] border border-[#c2d58a]/40 rounded text-xs text-[#c2d58a] flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Sparkles size={14} className="text-[#c2d58a]" />
                      <span>{couponData.message}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setCouponData(null); setCouponCode(''); }}
                      className="text-[#858a94] hover:text-white text-[11px]"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {/* Price Calculation Breakdown */}
              <div className="p-3.5 bg-[#181818] border border-white/10 rounded space-y-1.5 text-xs">
                <div className="flex justify-between text-[#b2b6bd]">
                  <span>Tournament Entry Fee</span>
                  <span className="font-mono-numbers font-medium text-white">₹{originalFee}</span>
                </div>

                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#c2d58a]">
                    <span>Coupon Discount ({couponData?.code})</span>
                    <span className="font-mono-numbers font-medium">- ₹{discountAmount}</span>
                  </div>
                )}

                <div className="border-t border-white/10 pt-2 flex justify-between items-center text-sm font-bold text-white">
                  <span>Final Payable Amount</span>
                  <span className="font-mono-numbers text-base text-[#f28b4b]">
                    {finalPayable === 0 ? <span className="text-[#c2d58a]">₹0 (FREE)</span> : `₹${finalPayable}`}
                  </span>
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full py-3 px-4 rounded font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg mt-2 ${
                  finalPayable === 0
                    ? 'bg-[#c2d58a] hover:bg-[#d4e69d] text-black'
                    : 'bg-[#f28b4b] hover:bg-[#f59e6c] text-black'
                }`}
              >
                {isSubmitting ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : finalPayable === 0 ? (
                  <>
                    <ShieldCheck size={16} />
                    <span>Complete Free Registration (₹0)</span>
                  </>
                ) : (
                  <>
                    <CreditCard size={16} />
                    <span>Pay ₹{finalPayable} & Confirm Slot</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

