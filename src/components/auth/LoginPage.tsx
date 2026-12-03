import React, { useState } from 'react';
import { useDemo } from '../../context/DemoContext';
import { BrandLogo } from '../common/BrandLogo';
import { Lock, Mail, ArrowRight, AlertCircle, UtensilsCrossed } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { loginStaff, setActiveWorkspace, authUser, getPermittedRouteForRole, logoutStaff } =
    useDemo();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setSubmitting(true);
    const res = await loginStaff(email.trim(), password);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Invalid credentials.');
    }
  };

  if (authUser) {
    const dest = getPermittedRouteForRole(authUser.role);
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
              onClick={() => setActiveWorkspace(dest.workspace, dest.ownerTab)}
              className="btn-editorial-primary w-full"
            >
              <span>Go to {authUser.role.toUpperCase()} Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void logoutStaff()}
              className="btn-editorial-secondary w-full"
            >
              Sign Out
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
          <div className="type-eyebrow text-[#596B45] pt-1">Staff, Manager &amp; Admin Portal</div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">
            Sign In to ADUKKALA Suite
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5 text-[14px] sm:text-[15px]">
          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2.5 text-[14px]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="block font-semibold text-[#20201E] mb-2">
              Work Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#77736D] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="role@adukkala.in"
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
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-11 pr-4 py-3 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl text-[#20201E] focus:border-[#596B45] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-editorial-primary w-full disabled:opacity-50"
          >
            <span>{submitting ? 'Authenticating...' : 'Sign In Securely'}</span>
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>

          <div className="pt-4 border-t border-[#E2DBD0] text-center space-y-2.5">
            <p className="text-[13px] text-[#77736D]">
              Dining guests do not need an account to order from a table QR code.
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
