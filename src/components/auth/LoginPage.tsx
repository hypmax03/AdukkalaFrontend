import React, { useState, useEffect, useRef } from 'react';
import { useDemo } from '../../context/DemoContext';
import { BrandLogo } from '../common/BrandLogo';
import { loadGoogleIdentityScript } from '../../utils/googleAuth';
import {
  Lock,
  Mail,
  User,
  Phone,
  ArrowRight,
  AlertCircle,
  UtensilsCrossed
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const {
    loginStaff,
    loginWithGoogle,
    getGoogleClientId,
    registerCustomer,
    setActiveWorkspace,
    authUser,
    getPermittedRouteForRole,
    logoutStaff
  } = useDemo();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [googleReady, setGoogleReady] = useState<boolean>(false);
  const [googleConfigMissing, setGoogleConfigMissing] = useState<boolean>(false);
  const [googleLoadFailed, setGoogleLoadFailed] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const googleButtonContainerRef = useRef<HTMLDivElement | null>(null);
  const initializedClientIdRef = useRef<string | null>(null);
  const loginWithGoogleRef = useRef(loginWithGoogle);

  useEffect(() => {
    loginWithGoogleRef.current = loginWithGoogle;
  }, [loginWithGoogle]);

  useEffect(() => {
    if (authUser) return;
    let cancelled = false;

    const initGoogleButton = async () => {
      const clientId = await getGoogleClientId();
      if (cancelled) return;
      if (!clientId) {
        setGoogleConfigMissing(true);
        setGoogleReady(false);
        return;
      }

      setGoogleConfigMissing(false);
      const loaded = await loadGoogleIdentityScript();
      if (cancelled) return;
      if (!loaded || !window.google?.accounts?.id) {
        setGoogleLoadFailed(true);
        return;
      }

      const container = googleButtonContainerRef.current;
      if (!container) return;

      container.innerHTML = '';
      if (initializedClientIdRef.current !== clientId) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response?.credential) {
              setErrorMsg('Google Sign-In did not return a credential token. Please try again.');
              return;
            }
            setErrorMsg(null);
            setGoogleSubmitting(true);
            const result = await loginWithGoogleRef.current(response.credential);
            if (!cancelled) {
              setGoogleSubmitting(false);
              if (!result.ok) {
                setErrorMsg(result.error || 'Google Sign-In failed.');
              }
            }
          }
        });
        initializedClientIdRef.current = clientId;
      }

      const buttonWidth = Math.min(360, Math.max(220, container.clientWidth || 280));
      window.google.accounts.id.renderButton(container, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        width: buttonWidth
      });
      setGoogleReady(true);
      setGoogleLoadFailed(false);
    };

    void initGoogleButton();

    return () => {
      cancelled = true;
    };
  }, [authUser, getGoogleClientId, mode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || googleSubmitting) return;
    setErrorMsg(null);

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

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2.5 text-[14px]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Customer Google Identity Services Sign-In */}
          <div className="space-y-2.5">
            <div
              ref={googleButtonContainerRef}
              className="min-h-[44px] flex items-center justify-center"
            />
            {googleSubmitting && (
              <p className="text-center text-[12px] font-medium text-[#596B45]">
                Verifying your Google account...
              </p>
            )}
            {googleConfigMissing && (
              <div className="p-3 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] text-[12px] text-[#77736D] text-center">
                Google Sign-In is awaiting OAuth Client ID configuration (`VITE_GOOGLE_CLIENT_ID`). Customers and staff can still sign in below with email and password.
              </div>
            )}
            {googleLoadFailed && !googleConfigMissing && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[12px] text-amber-900 text-center">
                Unable to load Google Sign-In script. Check network/ad-blockers or use email and password below.
              </div>
            )}
            {googleReady && (
              <p className="text-center text-[11px] text-[#77736D]">
                For customers. Staff, Manager &amp; Admin accounts use email/username and password.
              </p>
            )}
          </div>

          <div className="relative flex items-center py-0.5">
            <div className="grow border-t border-[#E2DBD0]" />
            <span className="shrink px-3 text-[11px] uppercase tracking-[0.14em] text-[#77736D] font-semibold">
              Or with Email &amp; Password
            </span>
            <div className="grow border-t border-[#E2DBD0]" />
          </div>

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
                  Mobile Number <span className="text-[#77736D] font-normal">(optional)</span>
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
            disabled={submitting || googleSubmitting}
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
