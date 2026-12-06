import React, { useState, useEffect } from 'react';
import { useDemo } from '../../context/DemoContext';
import { BrandLogo } from '../common/BrandLogo';
import {
  Lock,
  Mail,
  User,
  Phone,
  KeyRound,
  ArrowRight,
  AlertCircle,
  UtensilsCrossed,
  CheckCircle2
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const {
    loginStaff,
    requestPhoneOtp,
    verifyPhoneOtp,
    registerCustomer,
    setActiveWorkspace,
    authUser,
    getPermittedRouteForRole,
    logoutStaff
  } = useDemo();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp'>('password');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpExpiresIn, setOtpExpiresIn] = useState(300);
  const [otpNotice, setOtpNotice] = useState<string | null>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = window.setInterval(() => {
      setOtpCooldown((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [otpCooldown]);

  const handleRequestOtp = async () => {
    if (submitting || otpCooldown > 0) return;
    setErrorMsg(null);
    setOtpNotice(null);
    if (!phone.trim()) {
      setErrorMsg('Please enter your registered mobile number.');
      return;
    }
    setSubmitting(true);
    const res = await requestPhoneOtp(phone.trim());
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Unable to send OTP.');
      return;
    }
    setOtpSent(true);
    setOtpCooldown(res.cooldownSeconds ?? 60);
    setOtpExpiresIn(res.expiresInSeconds ?? 300);
    setOtpNotice(
      `If ${phone.trim()} is linked to an ADUKKALA account, a 6-digit OTP has been sent via SMS.`
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    if (mode === 'login' && loginMethod === 'otp') {
      if (!otpSent) {
        await handleRequestOtp();
        return;
      }
      if (!otpCode.trim()) {
        setErrorMsg('Enter the 6-digit OTP sent to your mobile number.');
        return;
      }
      setSubmitting(true);
      const res = await verifyPhoneOtp(phone.trim(), otpCode.trim());
      setSubmitting(false);
      if (!res.ok) {
        setErrorMsg(res.error || 'OTP verification failed.');
      }
      return;
    }

    setSubmitting(true);
    const res =
      mode === 'login'
        ? await loginStaff(identifier.trim(), password)
        : await registerCustomer({
            name: name.trim(),
            username: username.trim() || undefined,
            email: identifier.trim(),
            phone: phone.trim() || undefined,
            password
          });

    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Authentication failed.');
    }
  };

  if (authUser) {
    const dest = getPermittedRouteForRole(authUser.role);
    const isOperationsRole = ['admin', 'manager', 'staff'].includes(authUser.role);

    return (
      <div className="min-h-[calc(100vh-80px)] bg-[#F7F4EE] flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#E2DBD0] p-6 sm:p-9 space-y-6 text-center shadow-lg">
          <div className="flex justify-center">
            <BrandLogo tone="dark" size="md" align="center" />
          </div>
          <div className="space-y-2">
            <div className="type-eyebrow text-[#596B45]">Active Session</div>
            <h1 className="type-section text-[#20201E]">Signed in as {authUser.name}</h1>
            <p className="type-body text-[#77736D]">
              Role: <strong className="uppercase text-[#20201E]">{authUser.role}</strong> ({authUser.email})
            </p>
          </div>
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setActiveWorkspace('profile')}
              className="btn-editorial-primary w-full"
            >
              <span>My Profile &amp; Account</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {isOperationsRole ? (
              <button
                type="button"
                onClick={() => setActiveWorkspace(dest.workspace, dest.ownerTab)}
                className="btn-editorial-secondary w-full"
              >
                <span>Go to {authUser.role.toUpperCase()} Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveWorkspace('tracking')}
                className="btn-editorial-secondary w-full"
              >
                <span>My Orders</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => void logoutStaff()}
              className="btn-editorial-secondary w-full"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#F7F4EE] flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-md w-full bg-white rounded-2xl border border-[#E2DBD0] overflow-hidden shadow-sm">
        <div className="p-6 sm:p-8 bg-[#F7F4EE] border-b border-[#E2DBD0] text-[#20201E] text-center space-y-3">
          <div className="flex justify-center">
            <BrandLogo tone="dark" size="md" align="center" />
          </div>
          <div className="type-eyebrow text-[#596B45] pt-1">ADUKKALA Account Portal</div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">
            {mode === 'login' ? 'Sign In to ADUKKALA' : 'Create Customer Account'}
          </h1>
          <p className="text-[13px] text-[#77736D]">
            {mode === 'login'
              ? 'Customer, Staff, Manager & Admin sign-in'
              : 'Track your personal orders and profile across visits'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5 text-[14px] sm:text-[15px]">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`py-2 rounded-lg text-[13px] font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-[#20201E] text-[#F7F4EE]'
                  : 'text-[#77736D] hover:text-[#20201E]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`py-2 rounded-lg text-[13px] font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-[#20201E] text-[#F7F4EE]'
                  : 'text-[#77736D] hover:text-[#20201E]'
              }`}
            >
              Create Account
            </button>
          </div>

          {mode === 'login' && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0]">
              <button
                type="button"
                onClick={() => {
                  setLoginMethod('password');
                  setErrorMsg(null);
                }}
                className={`py-2 rounded-lg text-[13px] font-semibold transition-colors ${
                  loginMethod === 'password'
                    ? 'bg-white text-[#20201E] shadow-xs border border-[#E2DBD0]'
                    : 'text-[#77736D] hover:text-[#20201E]'
                }`}
              >
                Password Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMethod('otp');
                  setErrorMsg(null);
                }}
                className={`py-2 rounded-lg text-[13px] font-semibold transition-colors ${
                  loginMethod === 'otp'
                    ? 'bg-white text-[#20201E] shadow-xs border border-[#E2DBD0]'
                    : 'text-[#77736D] hover:text-[#20201E]'
                }`}
              >
                Mobile + OTP
              </button>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2.5 text-[14px]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {mode === 'login' && loginMethod === 'otp' ? (
            <>
              <div>
                <label htmlFor="otp-phone" className="block font-semibold text-[#20201E] mb-2">
                  Registered Mobile Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#77736D] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    id="otp-phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (otpSent) {
                        setOtpSent(false);
                        setOtpCode('');
                        setOtpNotice(null);
                      }
                    }}
                    placeholder="+91 98765 43210"
                    className="w-full pl-11 pr-4 py-3 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl text-[#20201E] focus:border-[#596B45] focus:outline-none"
                  />
                </div>
                <p className="text-[12px] text-[#77736D] mt-1.5">
                  Supported for Customer, Staff, Manager &amp; Admin accounts with a linked mobile number.
                </p>
              </div>

              {otpNotice && (
                <div className="p-3.5 rounded-xl bg-[#596B45]/10 border border-[#596B45]/30 text-[#20201E] flex items-start gap-2.5 text-[13px]">
                  <CheckCircle2 className="w-4 h-4 text-[#596B45] shrink-0 mt-0.5" />
                  <div>
                    <div>{otpNotice}</div>
                    <div className="text-[12px] text-[#77736D] mt-0.5">
                      Code valid for {Math.floor(otpExpiresIn / 60)} minutes.
                    </div>
                  </div>
                </div>
              )}

              {otpSent && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="otp-code" className="block font-semibold text-[#20201E]">
                      6-Digit Verification Code
                    </label>
                    <button
                      type="button"
                      disabled={otpCooldown > 0 || submitting}
                      onClick={() => void handleRequestOtp()}
                      className="text-[12px] font-semibold text-[#596B45] hover:underline disabled:text-[#77736D] disabled:no-underline"
                    >
                      {otpCooldown > 0 ? `Resend in ${otpCooldown}s` : 'Resend OTP'}
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#77736D] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      id="otp-code"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      required
                      autoComplete="one-time-code"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="Enter 6-digit OTP"
                      className="w-full pl-11 pr-4 py-3 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl font-mono tracking-[0.25em] text-[#20201E] focus:border-[#596B45] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-editorial-primary w-full disabled:opacity-50"
              >
                <span>
                  {submitting
                    ? otpSent
                      ? 'Verifying OTP...'
                      : 'Sending OTP...'
                    : otpSent
                      ? 'Verify & Sign In'
                      : 'Send OTP'}
                </span>
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </button>
            </>
          ) : (
            <>
              {mode === 'register' && (
                <>
                  <div>
                    <label htmlFor="register-name" className="block font-semibold text-[#20201E] mb-2">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#77736D] absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        id="register-name"
                        type="text"
                        required
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Manu"
                        className="w-full pl-11 pr-4 py-3 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl text-[#20201E] focus:border-[#596B45] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="register-username" className="block font-semibold text-[#20201E] mb-2">
                      Username <span className="text-[#77736D] font-normal">(optional)</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#77736D] absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        id="register-username"
                        type="text"
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="e.g. manu"
                        className="w-full pl-11 pr-4 py-3 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl text-[#20201E] focus:border-[#596B45] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="register-phone" className="block font-semibold text-[#20201E] mb-2">
                      Mobile Number <span className="text-[#77736D] font-normal">(optional, for OTP login)</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#77736D] absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        id="register-phone"
                        type="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. +91 98765 43210"
                        className="w-full pl-11 pr-4 py-3 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl text-[#20201E] focus:border-[#596B45] focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label htmlFor="login-email" className="block font-semibold text-[#20201E] mb-2">
                  {mode === 'login' ? 'Email or Username' : 'Email Address'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#77736D] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type={mode === 'login' ? 'text' : 'email'}
                    required
                    autoComplete={mode === 'login' ? 'username' : 'email'}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={mode === 'login' ? 'username or email@adukkala.in' : 'you@example.com'}
                    className="w-full pl-11 pr-4 py-3 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl text-[#20201E] focus:border-[#596B45] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block font-semibold text-[#20201E] mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#77736D] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type="password"
                    required
                    minLength={mode === 'register' ? 6 : undefined}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'login' ? 'Enter your password' : 'Minimum 6 characters'}
                    className="w-full pl-11 pr-4 py-3 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl text-[#20201E] focus:border-[#596B45] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-editorial-primary w-full disabled:opacity-50"
              >
                <span>
                  {submitting
                    ? mode === 'login'
                      ? 'Authenticating...'
                      : 'Creating Account...'
                    : mode === 'login'
                      ? 'Sign In'
                      : 'Create Customer Account'}
                </span>
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </button>
            </>
          )}

          <div className="pt-4 border-t border-[#E2DBD0] text-center space-y-2.5">
            <p className="text-[13px] text-[#77736D]">
              Dining guests can also order directly from a table QR code without logging in.
            </p>
            <button
              type="button"
              onClick={() => setActiveWorkspace('landing')}
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#596B45] hover:underline"
            >
              <UtensilsCrossed className="w-4 h-4" />
              <span>Return to Dine-In Menu</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
