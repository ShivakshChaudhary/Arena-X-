import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, setStoredToken } from '../api';
import { X, Mail, Lock, Phone, ArrowRight, ShieldCheck, Sparkles, RefreshCw, KeyRound, AlertCircle } from 'lucide-react';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    authModalMode,
    pendingEmail,
    previewOtp,
    closeAuthModal,
    openAuthModal,
    setPendingOtpVerification,
    refreshMe,
    quickDemoLogin,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<'login' | 'register' | 'otp' | 'forgot_password'>('login');

  // Form states
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Status & feedback
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (authModalMode) {
      setActiveTab(authModalMode as any);
      setError(null);
      setSuccessMsg(null);
      if (authModalMode === 'otp' && previewOtp) {
        setOtpCode(previewOtp);
      }
    }
  }, [authModalMode, previewOtp]);

  // Cooldown countdown
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(c => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  if (!authModalOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await api.login({ email, password });
      setStoredToken(res.token);
      await refreshMe();
      closeAuthModal();
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await api.register({ email, phone, password, confirmPassword });
      setPendingOtpVerification(res.email, res.previewOtp);
      setResendCooldown(30);
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const targetEmail = pendingEmail || email;
      const res = await api.verifyOtp({ email: targetEmail, otp: otpCode });
      setStoredToken(res.token);
      await refreshMe();
      closeAuthModal();
    } catch (err: any) {
      setError(err.message || 'OTP verification failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setError(null);
    try {
      const targetEmail = pendingEmail || email;
      const res = await api.resendOtp(targetEmail);
      setSuccessMsg('New verification code sent!');
      if (res.previewOtp) {
        setOtpCode(res.previewOtp);
      }
      setResendCooldown(45);
    } catch (err: any) {
      setError(err.message || 'Failed to resend code');
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await api.forgotPassword(email);
      setSuccessMsg(res.message);
      if (res.previewOtp) {
        setOtpCode(res.previewOtp);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to request reset');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await api.resetPassword({ email, otp: otpCode, newPassword });
      setSuccessMsg(res.message);
      setTimeout(() => {
        setActiveTab('login');
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Password reset failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-md bg-[#111111] border border-white/10 rounded-xl overflow-hidden shadow-2xl">
        {/* Header bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#0c0c0c]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#f28b4b] animate-pulse"></span>
            <span className="eyebrow-10 text-[#f28b4b]">ARENA X ACCESS PORTAL</span>
          </div>
          <button
            onClick={closeAuthModal}
            className="text-[#b2b6bd] hover:text-white p-1 rounded-md transition-colors"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab switchers if on login/register */}
        {(activeTab === 'login' || activeTab === 'register') && (
          <div className="grid grid-cols-2 border-b border-white/10 bg-[#0c0c0c]">
            <button
              onClick={() => { setActiveTab('login'); setError(null); }}
              className={`py-3 text-xs font-bold tracking-wider uppercase transition-colors border-b-2 ${
                activeTab === 'login'
                  ? 'border-[#f28b4b] text-white bg-[#181818]'
                  : 'border-transparent text-[#858a94] hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setActiveTab('register'); setError(null); }}
              className={`py-3 text-xs font-bold tracking-wider uppercase transition-colors border-b-2 ${
                activeTab === 'register'
                  ? 'border-[#f28b4b] text-white bg-[#181818]'
                  : 'border-transparent text-[#858a94] hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-950/40 border border-red-500/30 rounded-md text-red-300 text-xs flex items-start gap-2">
              <AlertCircle size={15} className="shrink-0 mt-0.5 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 bg-[#c2d58a]/15 border border-[#c2d58a]/30 rounded-md text-[#c2d58a] text-xs flex items-start gap-2">
              <ShieldCheck size={15} className="shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* 1. SIGN IN FORM */}
          {activeTab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block eyebrow-10 text-[#858a94] mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#858a94]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="player@arenax.gg"
                    className="w-full bg-[#181818] border border-white/10 rounded-md pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-[#858a94] focus:outline-none focus:border-[#f28b4b] focus:ring-1 focus:ring-[#f28b4b]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="eyebrow-10 text-[#858a94]">Password</label>
                  <button
                    type="button"
                    onClick={() => { setActiveTab('forgot_password'); setError(null); }}
                    className="text-xs text-[#f28b4b] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#858a94]" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#181818] border border-white/10 rounded-md pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-[#858a94] focus:outline-none focus:border-[#f28b4b] focus:ring-1 focus:ring-[#f28b4b]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-[#f28b4b] hover:bg-[#f59e6c] text-black font-bold py-2.5 px-4 rounded-md text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                {isSubmitting ? <RefreshCw size={15} className="animate-spin" /> : <ArrowRight size={15} />}
                Sign In to Arena
              </button>
            </form>
          )}

          {/* 2. REGISTRATION FORM */}
          {activeTab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block eyebrow-10 text-[#858a94] mb-1">Email Address</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#858a94]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    className="w-full bg-[#181818] border border-white/10 rounded-md pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-[#858a94] focus:outline-none focus:border-[#f28b4b] focus:ring-1 focus:ring-[#f28b4b]"
                  />
                </div>
              </div>

              <div>
                <label className="block eyebrow-10 text-[#858a94] mb-1">Mobile Phone (10 digits)</label>
                <div className="relative">
                  <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#858a94]" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="9876543210"
                    maxLength={14}
                    className="w-full bg-[#181818] border border-white/10 rounded-md pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-[#858a94] focus:outline-none focus:border-[#f28b4b] focus:ring-1 focus:ring-[#f28b4b]"
                  />
                </div>
              </div>

              <div>
                <label className="block eyebrow-10 text-[#858a94] mb-1">Create Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#858a94]" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full bg-[#181818] border border-white/10 rounded-md pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-[#858a94] focus:outline-none focus:border-[#f28b4b] focus:ring-1 focus:ring-[#f28b4b]"
                  />
                </div>
              </div>

              <div>
                <label className="block eyebrow-10 text-[#858a94] mb-1">Confirm Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#858a94]" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full bg-[#181818] border border-white/10 rounded-md pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-[#858a94] focus:outline-none focus:border-[#f28b4b] focus:ring-1 focus:ring-[#f28b4b]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-[#f28b4b] hover:bg-[#f59e6c] text-black font-bold py-2.5 px-4 rounded-md text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2 shadow-md"
              >
                {isSubmitting ? <RefreshCw size={15} className="animate-spin" /> : <ShieldCheck size={15} />}
                Continue to Email OTP
              </button>
            </form>
          )}

          {/* 3. OTP VERIFICATION FORM */}
          {activeTab === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#f28b4b]/10 text-[#f28b4b] mb-2">
                  <ShieldCheck size={24} />
                </div>
                <h3 className="text-base font-semibold text-white">Enter 6-Digit Verification Code</h3>
                <p className="text-xs text-[#b2b6bd] mt-1">
                  Sent to <span className="text-white font-medium">{pendingEmail || email}</span>
                </p>
              </div>

              {/* Dev/Demo helper box for immediate friction-free testing */}
              {previewOtp && (
                <div className="p-3 bg-[#181818] border border-[#f28b4b]/30 rounded-md text-center">
                  <span className="eyebrow-10 text-[#858a94] block">Email Verification Code</span>
                  <div
                    onClick={() => setOtpCode(previewOtp)}
                    className="mt-1 font-mono-numbers text-xl font-bold tracking-widest text-[#f28b4b] cursor-pointer hover:underline"
                    title="Click to auto-fill code"
                  >
                    {previewOtp}
                  </div>
                  <span className="text-[10px] text-[#858a94]">(Click code to auto-fill)</span>
                </div>
              )}

              <div>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otpCode}
                  onChange={e => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="• • • • • •"
                  className="w-full bg-[#181818] border border-white/20 rounded-md py-3 text-center text-2xl font-mono-numbers tracking-[0.5em] text-white focus:outline-none focus:border-[#f28b4b] focus:ring-1 focus:ring-[#f28b4b]"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting || otpCode.length < 6}
                className="w-full bg-[#f28b4b] hover:bg-[#f59e6c] disabled:opacity-50 text-black font-bold py-2.5 px-4 rounded-md text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                {isSubmitting ? <RefreshCw size={15} className="animate-spin" /> : <ShieldCheck size={15} />}
                Verify & Activate Account
              </button>

              <div className="flex items-center justify-between text-xs text-[#b2b6bd] pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('register')}
                  className="hover:text-white"
                >
                  ← Edit details
                </button>
                <button
                  type="button"
                  disabled={resendCooldown > 0}
                  onClick={handleResendOtp}
                  className="text-[#f28b4b] hover:underline disabled:text-[#858a94]"
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
                </button>
              </div>
            </form>
          )}

          {/* 4. FORGOT PASSWORD FORM */}
          {activeTab === 'forgot_password' && (
            <div className="space-y-4">
              <div className="text-center">
                <KeyRound size={24} className="mx-auto text-[#f28b4b] mb-2" />
                <h3 className="text-base font-semibold text-white">Reset Account Password</h3>
                <p className="text-xs text-[#b2b6bd] mt-1">
                  Enter your email address to receive a secure recovery code.
                </p>
              </div>

              <form onSubmit={handleForgotPassword} className="space-y-3">
                <div>
                  <label className="block eyebrow-10 text-[#858a94] mb-1">Registered Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="player@arenax.gg"
                    className="w-full bg-[#181818] border border-white/10 rounded-md px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#f28b4b] focus:ring-1 focus:ring-[#f28b4b]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-white hover:bg-neutral-200 text-black font-bold py-2.5 px-4 rounded-md text-xs cursor-pointer transition-colors shadow-md"
                >
                  Send Reset Code
                </button>
              </form>

              {/* Once code sent, show reset fields */}
              {successMsg && (
                <form onSubmit={handleResetPassword} className="space-y-3 pt-3 border-t border-white/10">
                  <div>
                    <label className="block eyebrow-10 text-[#858a94] mb-1">6-Digit Code</label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={otpCode}
                      onChange={e => setOtpCode(e.target.value)}
                      placeholder="Enter OTP"
                      className="w-full bg-[#181818] border border-white/10 rounded-md px-3.5 py-2 text-xs font-mono-numbers text-white focus:outline-none focus:border-[#f28b4b]"
                    />
                  </div>
                  <div>
                    <label className="block eyebrow-10 text-[#858a94] mb-1">New Password</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full bg-[#181818] border border-white/10 rounded-md px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#f28b4b]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-[#f28b4b] hover:bg-[#f59e6c] text-black font-bold py-2.5 px-4 rounded-md text-xs cursor-pointer shadow-md"
                  >
                    Update Password & Login
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('login')}
                className="w-full text-center text-xs text-[#858a94] hover:text-white pt-2 cursor-pointer"
              >
                Back to Sign In
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
