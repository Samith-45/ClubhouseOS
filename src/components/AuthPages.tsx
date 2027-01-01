import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { FIREBASE_CONSOLE_AUTH_PROVIDERS_URL } from '../firebase';
import { AppRoute, type AppRole, type ResidentBlockOption } from '../types/clubhouse';
import {
  formatRoleLabel,
  mapFirebaseAuthError,
  validateEmailField,
  validateEmailSignupInput,
  validateLoginInput,
} from '../utils/authValidation';

interface AuthNavProps {
  onNavigate: (route: AppRoute) => void;
}

export function AuthShell({
  children,
  onNavigate,
  wide = false,
}: {
  children: React.ReactNode;
  onNavigate: (route: AppRoute) => void;
  wide?: boolean;
}) {
  return (
    <div className="min-h-screen w-full bg-[#F6F8FB] flex flex-col overflow-x-hidden">
      <header className="h-16 border-b border-[#E2E8F0] bg-white px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate(AppRoute.Landing)}
          className="inline-flex items-center gap-2.5 text-[#091220] hover:text-[#1D4ED8] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
        >
          <Building2 className="h-5 w-5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
          <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
            ClubhouseOS
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate(AppRoute.Landing)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#091220] transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Return to home</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div
          className={`w-full rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-sm ${
            wide ? 'max-w-[680px]' : 'max-w-[440px]'
          }`}
        >
          {children}
        </div>
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white px-4 py-4 text-center text-xs text-[#64748B] shrink-0">
        Subhishi Polam Luxury Apartments · Secure Role-Based Workspace
      </footer>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function LoginPage({ onNavigate }: AuthNavProps) {
  const { signIn, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [needsEmailProviderSetup, setNeedsEmailProviderSetup] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const handleGoogleSignIn = async () => {
    setFormError(null);
    setNeedsEmailProviderSetup(false);
    setGoogleSubmitting(true);
    try {
      const targetRoute = await signInWithGoogle(rememberMe);
      onNavigate(targetRoute);
    } catch (err) {
      setFormError(mapFirebaseAuthError(err));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setNeedsEmailProviderSetup(false);
    const check = validateLoginInput({ email, password });
    setFieldErrors(check.errors);
    if (!check.valid) return;

    setSubmitting(true);
    try {
      const targetRoute = await signIn(email, password, rememberMe);
      onNavigate(targetRoute);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/operation-not-allowed') {
        setNeedsEmailProviderSetup(true);
      }
      setFormError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = submitting || googleSubmitting;

  return (
    <AuthShell onNavigate={onNavigate}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#091220] leading-tight">
            Sign in to ClubhouseOS
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed">
            One unified entrance for residents, managers, staff, and administrators.
          </p>
        </div>

        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs text-[#991B1B] leading-relaxed"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex flex-col gap-1.5 min-w-0">
              <p className="break-words">{formError}</p>
              {needsEmailProviderSetup ? (
                <a
                  href={FIREBASE_CONSOLE_AUTH_PROVIDERS_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold underline hover:text-[#7F1D1D]"
                >
                  Open Firebase Authentication Providers
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Method 1: Continue with Google */}
        <button
          type="button"
          disabled={isBusy}
          onClick={handleGoogleSignIn}
          className="w-full h-11 inline-flex items-center justify-center gap-2.5 rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F6F8FB] transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          {googleSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
          ) : (
            <GoogleIcon />
          )}
          <span className="whitespace-nowrap">
            {googleSubmitting ? 'Connecting to Google...' : 'Continue with Google'}
          </span>
        </button>

        {/* Clean non-overlapping OR divider */}
        <div className="flex items-center gap-3" role="separator" aria-label="or continue with email">
          <div className="h-px flex-1 bg-[#E2E8F0]" />
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#64748B] shrink-0 leading-none">
            or
          </span>
          <div className="h-px flex-1 bg-[#E2E8F0]" />
        </div>

        {/* Method 2: Continue with Email */}
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-email" className="text-xs font-medium text-[#334155]">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              disabled={isBusy}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
              }}
              placeholder="name@example.com"
              className={`w-full h-11 rounded-lg border px-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:bg-[#F8FAFC] ${
                fieldErrors.email
                  ? 'border-[#DC2626] focus:border-[#DC2626]'
                  : 'border-[#CBD5E1] focus:border-[#1D4ED8]'
              }`}
            />
            {fieldErrors.email ? (
              <p className="text-xs text-[#DC2626]">{fieldErrors.email}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-password" className="text-xs font-medium text-[#334155]">
              Password
            </label>
            <div className="flex items-stretch">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                disabled={isBusy}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                }}
                placeholder="Enter your password"
                className={`flex-1 min-w-0 h-11 rounded-l-lg border border-r-0 px-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:bg-[#F8FAFC] ${
                  fieldErrors.password
                    ? 'border-[#DC2626] focus:border-[#DC2626]'
                    : 'border-[#CBD5E1] focus:border-[#1D4ED8]'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className={`w-11 h-11 shrink-0 inline-flex items-center justify-center rounded-r-lg border border-l-0 bg-white text-[#64748B] hover:text-[#0F172A] transition-colors ${
                  fieldErrors.password ? 'border-[#DC2626]' : 'border-[#CBD5E1]'
                }`}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.password ? (
              <p className="text-xs text-[#DC2626]">{fieldErrors.password}</p>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-3 text-xs pt-0.5">
            <label className="inline-flex items-center gap-2 text-[#475569] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                disabled={isBusy}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-[#CBD5E1] text-[#1D4ED8] focus:ring-[#1D4ED8]"
              />
              <span>Remember me</span>
            </label>
            <button
              type="button"
              onClick={() => onNavigate(AppRoute.ForgotPassword)}
              className="font-medium text-[#1D4ED8] hover:text-[#1E40AF] transition-colors whitespace-nowrap"
            >
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            disabled={isBusy}
            className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#091220] px-4 text-sm font-semibold text-white hover:bg-[#162944] transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" /> : null}
            <span>{submitting ? 'Signing in...' : 'Continue with Email'}</span>
          </button>
        </form>

        <div className="pt-4 border-t border-[#E2E8F0] text-center text-xs text-[#475569] leading-relaxed">
          New to Subhishi Polam?{' '}
          <button
            type="button"
            onClick={() => onNavigate(AppRoute.Register)}
            className="font-semibold text-[#1D4ED8] hover:text-[#1E40AF]"
          >
            Create an account
          </button>
        </div>
      </div>
    </AuthShell>
  );
}

export function RegisterPage({ onNavigate }: AuthNavProps) {
  const { registerWithEmail, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [needsEmailProviderSetup, setNeedsEmailProviderSetup] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const handleGoogleSignup = async () => {
    setFormError(null);
    setNeedsEmailProviderSetup(false);
    setGoogleSubmitting(true);
    try {
      const targetRoute = await signInWithGoogle(true);
      onNavigate(targetRoute);
    } catch (err) {
      setFormError(mapFirebaseAuthError(err));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setNeedsEmailProviderSetup(false);
    const check = validateEmailSignupInput({
      email,
      password,
      confirmPassword,
    });
    setFieldErrors(check.errors);
    if (!check.valid) return;

    setSubmitting(true);
    try {
      const targetRoute = await registerWithEmail(email, password, true);
      onNavigate(targetRoute);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/operation-not-allowed') {
        setNeedsEmailProviderSetup(true);
      }
      setFormError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = submitting || googleSubmitting;

  return (
    <AuthShell onNavigate={onNavigate}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#091220]">
            Create your account
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed">
            Sign up with Google or Email to choose your role — Resident, Administrator, Manager, or Worker — in the unified onboarding flow.
          </p>
        </div>

        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs text-[#991B1B] leading-relaxed"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex flex-col gap-1.5">
              <p>{formError}</p>
              {needsEmailProviderSetup ? (
                <a
                  href={FIREBASE_CONSOLE_AUTH_PROVIDERS_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold underline hover:text-[#7F1D1D]"
                >
                  Open Firebase Authentication Providers
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Unified Entry 1: Google */}
        <button
          type="button"
          data-auth-provider="google"
          onClick={() => void handleGoogleSignup()}
          disabled={isBusy}
          className="w-full h-11 inline-flex items-center justify-center gap-3 rounded-lg border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors disabled:opacity-60"
        >
          {googleSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin shrink-0 text-[#1D4ED8]" aria-hidden="true" />
          ) : (
            <GoogleIcon />
          )}
          <span>{googleSubmitting ? 'Connecting to Google...' : 'Continue with Google'}</span>
        </button>

        {/* Clean non-overlapping OR divider */}
        <div
          role="separator"
          aria-label="or register with email"
          className="flex items-center gap-3 my-1"
        >
          <span className="h-px flex-1 bg-[#E2E8F0]" />
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#64748B] shrink-0">
            or
          </span>
          <span className="h-px flex-1 bg-[#E2E8F0]" />
        </div>

        {/* Unified Entry 2: Email account creation -> /onboarding */}
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <label htmlFor="reg-email" className="text-xs font-medium text-[#334155]">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              disabled={isBusy}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
              }}
              placeholder="name@example.com"
              className="w-full h-11 rounded-lg border border-[#CBD5E1] px-3.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
            {fieldErrors.email ? (
              <p className="text-xs text-[#DC2626]">{fieldErrors.email}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="reg-password" className="text-xs font-medium text-[#334155]">
              Password
            </label>
            <div className="flex items-stretch">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                disabled={isBusy}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                }}
                placeholder="Minimum 6 characters"
                className="flex-1 min-w-0 h-11 rounded-l-lg border border-r-0 border-[#CBD5E1] px-3.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="w-11 h-11 shrink-0 inline-flex items-center justify-center rounded-r-lg border border-l-0 border-[#CBD5E1] bg-white text-[#64748B] hover:text-[#0F172A]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.password ? (
              <p className="text-xs text-[#DC2626]">{fieldErrors.password}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="reg-confirm" className="text-xs font-medium text-[#334155]">
              Confirm password
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              disabled={isBusy}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((p) => ({ ...p, confirmPassword: '' }));
                }
              }}
              placeholder="Re-enter your password"
              className="w-full h-11 rounded-lg border border-[#CBD5E1] px-3.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
            {fieldErrors.confirmPassword ? (
              <p className="text-xs text-[#DC2626]">{fieldErrors.confirmPassword}</p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={isBusy}
            className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#091220] px-4 text-sm font-semibold text-white hover:bg-[#162944] transition-colors disabled:opacity-60 mt-1"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" /> : null}
            <span>{submitting ? 'Creating account...' : 'Continue to Role Selection'}</span>
          </button>
        </form>

        <p className="text-[11px] text-[#64748B] leading-relaxed text-center">
          Your requested role is never granted automatically. Privileged and resident applications require administrator verification.
        </p>

        <div className="pt-4 border-t border-[#E2E8F0] text-center text-xs text-[#475569]">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => onNavigate(AppRoute.Login)}
            className="font-semibold text-[#1D4ED8] hover:text-[#1E40AF]"
          >
            Sign In
          </button>
        </div>
      </div>
    </AuthShell>
  );
}

export function ForgotPasswordPage({ onNavigate }: AuthNavProps) {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const err = validateEmailField(email);
    setEmailError(err);
    if (err) return;

    setSubmitting(true);
    try {
      await sendPasswordReset(email);
      setSentTo(email.trim().toLowerCase());
    } catch (error) {
      setFormError(mapFirebaseAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell onNavigate={onNavigate}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#091220]">
            Reset Password
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed">
            Enter your registered email address and we will send a password reset link.
          </p>
        </div>

        {sentTo ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-xs text-[#166534] leading-relaxed"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <p className="font-semibold">Reset link requested</p>
              <p>
                If an account exists for <span className="font-mono">{sentTo}</span>, a password reset email has been dispatched.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            {formError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs text-[#991B1B]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reset-email" className="text-xs font-medium text-[#334155]">
                Email address
              </label>
              <input
                id="reset-email"
                type="email"
                autoComplete="email"
                value={email}
                disabled={submitting}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError(null);
                }}
                placeholder="name@example.com"
                className="w-full h-11 rounded-lg border border-[#CBD5E1] px-3.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
              {emailError ? <p className="text-xs text-[#DC2626]">{emailError}</p> : null}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#091220] px-4 text-sm font-semibold text-white hover:bg-[#162944] disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              <span>{submitting ? 'Sending link...' : 'Send Reset Link'}</span>
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-[#E2E8F0] text-center text-xs">
          <button
            type="button"
            onClick={() => onNavigate(AppRoute.Login)}
            className="font-semibold text-[#1D4ED8] hover:text-[#1E40AF]"
          >
            Back to Sign In
          </button>
        </div>
      </div>
    </AuthShell>
  );
}

export function AccessDeniedPage({
  role,
  email,
  statusLabel,
  reason,
  onNavigate,
}: {
  role: AppRole | null;
  email: string | null;
  statusLabel?: string | null;
  reason?: string | null;
  onNavigate: (route: AppRoute) => void;
}) {
  const { logout } = useAuth();

  const handleSignOut = async () => {
    await logout();
    onNavigate(AppRoute.Login);
  };

  return (
    <AuthShell onNavigate={onNavigate}>
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3 text-[#991B1B]">
          <ShieldAlert className="h-6 w-6 shrink-0" aria-hidden="true" />
          <h1 className="font-display text-xl font-bold text-[#091220]">
            Access Restricted
          </h1>
        </div>

        <p className="text-sm text-[#475569] leading-relaxed">
          {reason || 'Your account does not currently have permission to open this workspace section.'}
        </p>

        <div className="rounded-lg border border-[#E2E8F0] bg-[#F6F8FB] p-4 flex flex-col gap-1.5 text-xs">
          <p className="text-[#64748B]">
            Account:{' '}
            <span className="font-mono text-[#091220] break-all">{email ?? 'Not signed in'}</span>
          </p>
          {statusLabel ? (
            <p className="text-[#64748B]">
              Status: <span className="font-semibold text-[#091220]">{statusLabel}</span>
            </p>
          ) : null}
          <p className="text-[#64748B]">
            Assigned role:{' '}
            <span className="font-semibold text-[#091220]">
              {role ? formatRoleLabel(role) : 'Not approved / unassigned'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {role ? (
            <button
              type="button"
              onClick={() =>
                onNavigate(
                  role === 'ADMINISTRATOR'
                    ? AppRoute.Admin
                    : role === 'MANAGER'
                      ? AppRoute.ManagerDashboard
                      : role === 'WORKER'
                        ? AppRoute.WorkerDashboard
                        : AppRoute.Dashboard,
                )
              }
              className="rounded-lg bg-[#091220] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162944] transition-colors"
            >
              Go to {formatRoleLabel(role)} Dashboard
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#334155] hover:bg-[#EFF3F8] transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>

        <p className="text-[11px] text-[#64748B] leading-relaxed">
          For account review or suspension inquiries, contact the Clubhouse Administrator at the Floor 4 Manager Cabin.
        </p>
      </div>
    </AuthShell>
  );
}
