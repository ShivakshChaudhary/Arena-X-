import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import type { TournamentRegistration } from '../types';
import {
  User as UserIcon,
  Phone,
  Mail,
  ShieldCheck,
  Gamepad2,
  Lock,
  Wallet as WalletIcon,
  Trophy,
  Calendar,
  KeyRound,
  Check,
  AlertCircle,
  Crosshair,
  Flame,
  RefreshCw,
  Edit2,
  ExternalLink,
} from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { user, profile, gameProfiles, wallet, refreshMe, setGameProfileModal } = useAuth();

  // Profile edit state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [username, setUsername] = useState(profile?.username || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  // Registration history state
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [loadingRegs, setLoadingRegs] = useState(true);

  useEffect(() => {
    if (profile) {
      setUsername(profile.username);
      setBio(profile.bio || '');
    }
    if (user) {
      setPhone(user.phone);
    }
  }, [profile, user]);

  useEffect(() => {
    setLoadingRegs(true);
    api.getMyRegistrations()
      .then(res => setRegistrations(res.all || []))
      .catch(err => console.error(err))
      .finally(() => setLoadingRegs(false));
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      await api.updateUserProfile({ username, phone, bio });
      await refreshMe();
      setProfileMsg({ type: 'success', text: 'Profile updated successfully!' });
      setIsEditingProfile(false);
    } catch (err: any) {
      setProfileMsg({ type: 'error', text: err.message || 'Failed to update profile' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'New passwords do not match' });
      return;
    }
    setSavingPassword(true);
    setPasswordMsg(null);
    try {
      await api.changePassword({ currentPassword, newPassword, confirmPassword });
      setPasswordMsg({ type: 'success', text: 'Password changed successfully!' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPasswordMsg({ type: 'error', text: err.message || 'Failed to change password' });
    } finally {
      setSavingPassword(false);
    }
  };

  const bgmiProfile = gameProfiles.find(gp => gp.game === 'BGMI');
  const ffProfile = gameProfiles.find(gp => gp.game === 'FreeFire');

  return (
    <div className="min-h-screen bg-[#07080a] text-white py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-24">
      {/* Title */}
      <div className="pb-6 border-b border-white/10">
        <span className="eyebrow text-amber-400">PLAYER ACCOUNT CENTER</span>
        <h1 className="text-2xl sm:text-3xl font-black text-white mt-0.5">Player Profile & Game IDs</h1>
        <p className="text-xs text-[#b2b6bd] mt-1">
          Manage your verified contact details, BGMI and Free Fire identities, wallet balance, and tournament history.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-6">
        {/* Left Column: Profile Card + Game Profiles */}
        <div className="space-y-6 lg:col-span-1">
          {/* Main User Card */}
          <div className="p-5 bg-[#101318] border border-white/10 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/30 text-amber-400 font-black text-2xl flex items-center justify-center">
                {(profile?.username || user?.email || 'P')[0].toUpperCase()}
              </div>
              <button
                onClick={() => setIsEditingProfile(!isEditingProfile)}
                className="px-3 py-1.5 rounded-md bg-[#171b22] hover:bg-[#202530] text-[#b2b6bd] hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Edit2 size={13} />
                <span>{isEditingProfile ? 'Cancel' : 'Edit'}</span>
              </button>
            </div>

            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-1.5">
                <span>{profile?.username || 'Gamer'}</span>
                {user?.isVerified && (
                  <span title="Email Verified">
                    <ShieldCheck size={18} className="text-emerald-400" />
                  </span>
                )}
              </h2>
              <div className="text-xs text-[#656a76]">{user?.email}</div>
            </div>

            {profileMsg && (
              <div
                className={`p-2.5 rounded-md text-xs flex items-center gap-2 ${
                  profileMsg.type === 'success'
                    ? 'bg-emerald-950/40 border border-emerald-500/30 text-emerald-300'
                    : 'bg-red-950/40 border border-red-500/30 text-red-300'
                }`}
              >
                {profileMsg.type === 'success' ? <Check size={14} /> : <AlertCircle size={14} />}
                <span>{profileMsg.text}</span>
              </div>
            )}

            {isEditingProfile ? (
              <form onSubmit={handleUpdateProfile} className="space-y-3 pt-2 border-t border-white/10">
                <div>
                  <label className="block text-[11px] text-[#656a76] mb-1">Username</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#656a76] mb-1">Mobile Phone</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#656a76] mb-1">Bio / Status</label>
                  <input
                    type="text"
                    value={bio}
                    onChange={e => setBio(e.target.value)}
                    placeholder="Competitive Assaulter"
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full bg-white hover:bg-neutral-200 text-black font-semibold py-2 rounded-md text-xs transition-colors"
                >
                  {savingProfile ? 'Saving...' : 'Save Profile Changes'}
                </button>
              </form>
            ) : (
              <div className="space-y-2 pt-2 border-t border-white/10 text-xs text-[#b2b6bd]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[#656a76]">
                    <Phone size={13} /> Mobile
                  </span>
                  <span className="text-white font-mono-numbers">{user?.phone || 'Not added'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[#656a76]">
                    <Mail size={13} /> Status
                  </span>
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <Check size={12} /> Email Verified
                  </span>
                </div>
                {profile?.bio && (
                  <div className="pt-2 text-[11px] text-[#8e93a0] italic">
                    "{profile.bio}"
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Game Profiles Cards (BGMI & Free Fire) */}
          <div className="p-5 bg-[#101318] border border-white/10 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="eyebrow flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-amber-400" />
                <span>GAME IDENTITIES</span>
              </span>
              <button
                onClick={() => setGameProfileModal(true)}
                className="text-xs text-amber-400 hover:underline font-semibold"
              >
                Configure
              </button>
            </div>

            {/* BGMI Profile */}
            <div className="p-3.5 bg-[#171b22] border border-amber-500/20 rounded-lg space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-amber-400 flex items-center gap-1">
                  <Crosshair size={13} /> BGMI Profile
                </span>
                <span className="text-[10px] text-[#656a76]">{bgmiProfile?.rank || 'Ace'}</span>
              </div>
              {bgmiProfile ? (
                <div className="text-xs">
                  <div className="font-semibold text-white">{bgmiProfile.inGameUsername}</div>
                  <div className="text-[#8e93a0] font-mono-numbers text-[11px]">UID: {bgmiProfile.gameUid}</div>
                </div>
              ) : (
                <div className="text-xs text-[#656a76]">
                  No BGMI UID linked.{' '}
                  <button onClick={() => setGameProfileModal(true)} className="text-amber-400 hover:underline">
                    Add UID
                  </button>
                </div>
              )}
            </div>

            {/* Free Fire Profile */}
            <div className="p-3.5 bg-[#171b22] border border-orange-500/20 rounded-lg space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-orange-400 flex items-center gap-1">
                  <Flame size={13} /> Free Fire Profile
                </span>
                <span className="text-[10px] text-[#656a76]">{ffProfile?.rank || 'Grandmaster'}</span>
              </div>
              {ffProfile ? (
                <div className="text-xs">
                  <div className="font-semibold text-white">{ffProfile.inGameUsername}</div>
                  <div className="text-[#8e93a0] font-mono-numbers text-[11px]">UID: {ffProfile.gameUid}</div>
                </div>
              ) : (
                <div className="text-xs text-[#656a76]">
                  No Free Fire UID linked.{' '}
                  <button onClick={() => setGameProfileModal(true)} className="text-orange-400 hover:underline">
                    Add UID
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Wallet Stats + Registration History + Change Password */}
        <div className="space-y-6 lg:col-span-2">
          {/* Wallet & Career Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 bg-[#101318] border border-white/10 rounded-xl">
              <div className="text-[10px] uppercase font-semibold text-[#656a76] tracking-wider flex items-center gap-1">
                <WalletIcon size={12} className="text-amber-400" />
                <span>Wallet Balance</span>
              </div>
              <div className="text-2xl font-black text-amber-400 font-mono-numbers mt-1">
                ₹{wallet ? wallet.balance : 0}
              </div>
              <div className="text-[10px] text-[#656a76] mt-0.5">Instant Withdrawal</div>
            </div>

            <div className="p-4 bg-[#101318] border border-white/10 rounded-xl">
              <div className="text-[10px] uppercase font-semibold text-[#656a76] tracking-wider flex items-center gap-1">
                <Trophy size={12} className="text-emerald-400" />
                <span>Career Earnings</span>
              </div>
              <div className="text-2xl font-black text-white font-mono-numbers mt-1">
                ₹{profile?.totalEarnings || 0}
              </div>
              <div className="text-[10px] text-[#656a76] mt-0.5">Verified Payouts</div>
            </div>

            <div className="p-4 bg-[#101318] border border-white/10 rounded-xl">
              <div className="text-[10px] uppercase font-semibold text-[#656a76] tracking-wider">
                Matches Played
              </div>
              <div className="text-2xl font-black text-white font-mono-numbers mt-1">
                {profile?.matchesPlayed || 0}
              </div>
              <div className="text-[10px] text-[#656a76] mt-0.5">Total Registered</div>
            </div>

            <div className="p-4 bg-[#101318] border border-white/10 rounded-xl">
              <div className="text-[10px] uppercase font-semibold text-[#656a76] tracking-wider">
                Tournaments Won
              </div>
              <div className="text-2xl font-black text-amber-400 font-mono-numbers mt-1">
                {profile?.matchesWon || 0}
              </div>
              <div className="text-[10px] text-[#656a76] mt-0.5">1st Place Trophies</div>
            </div>
          </div>

          {/* Registration History Table */}
          <div className="p-5 bg-[#101318] border border-white/10 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="eyebrow">REGISTRATION & RECEIPT HISTORY</span>
              <span className="text-xs text-[#656a76] font-mono-numbers">
                {registrations.length} Registrations
              </span>
            </div>

            {loadingRegs ? (
              <div className="py-8 text-center text-xs text-[#656a76]">Loading history...</div>
            ) : registrations.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#656a76]">
                No tournament registrations yet. Join a match from the Tournaments page!
              </div>
            ) : (
              <div className="divide-y divide-white/5 border border-white/5 rounded-lg overflow-hidden bg-[#141820] text-xs">
                <div className="grid grid-cols-12 p-3 bg-[#0e1116] font-semibold text-[#656a76] text-[11px] uppercase">
                  <div className="col-span-4">Tournament</div>
                  <div className="col-span-3">Reg ID / Slot</div>
                  <div className="col-span-2">Fee Paid</div>
                  <div className="col-span-3 text-right">Status</div>
                </div>

                {registrations.map(item => {
                  const reg = item.registration as TournamentRegistration;
                  const tourn = item.tournament;
                  return (
                    <div key={reg.id} className="grid grid-cols-12 p-3 items-center hover:bg-[#1a1f28]">
                      <div className="col-span-4">
                        <div className="font-semibold text-white truncate">{tourn?.title || 'Tournament'}</div>
                        <div className="text-[10px] text-[#656a76]">{tourn?.game} • {tourn?.map}</div>
                      </div>
                      <div className="col-span-3">
                        <div className="font-mono-numbers font-medium text-amber-300">{reg.registrationId}</div>
                        <div className="text-[10px] text-[#656a76]">Slot #{reg.slotNumber}</div>
                      </div>
                      <div className="col-span-2 font-mono-numbers text-emerald-400 font-semibold">
                        {reg.finalAmountPaid === 0 ? 'FREE' : `₹${reg.finalAmountPaid}`}
                      </div>
                      <div className="col-span-3 text-right">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-950/40 text-emerald-400 border border-emerald-500/20">
                          Confirmed
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Change Password Form */}
          <div className="p-5 bg-[#101318] border border-white/10 rounded-xl space-y-4">
            <div className="flex items-center gap-2">
              <Lock size={16} className="text-amber-400" />
              <span className="eyebrow">ACCOUNT SECURITY & PASSWORD</span>
            </div>

            {passwordMsg && (
              <div
                className={`p-2.5 rounded-md text-xs flex items-center gap-2 ${
                  passwordMsg.type === 'success'
                    ? 'bg-emerald-950/40 border border-emerald-500/30 text-emerald-300'
                    : 'bg-red-950/40 border border-red-500/30 text-red-300'
                }`}
              >
                {passwordMsg.type === 'success' ? <Check size={14} /> : <AlertCircle size={14} />}
                <span>{passwordMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-[#656a76] mb-1">Current Password</label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#656a76] mb-1">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Min 6 chars"
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#656a76] mb-1">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full bg-[#171b22] border border-white/10 rounded-md px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="px-4 py-2 bg-white hover:bg-neutral-200 text-black font-semibold rounded-md text-xs transition-colors"
                >
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
