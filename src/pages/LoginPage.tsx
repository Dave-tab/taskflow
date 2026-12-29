import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckSquare } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { PasswordInput } from '../components/common/PasswordInput';
import { useAuth } from '../hooks/useAuth';
import { usePageSeo } from '../hooks/usePageSeo';
import { useToast } from '../hooks/useToast';
import { getAuthErrorMessage } from '../utils/errorMessages';
import { validateEmail, validatePassword, VALIDATION_LIMITS } from '../utils/validation';

interface LocationState {
  from?: {
    pathname?: string;
    search?: string;
  };
}

export function LoginPage() {
  usePageSeo({
    title: 'Sign In — TaskFlow',
    description:
      'Sign in to your private TaskFlow account to access your personal lists, reusable checklists, and upcoming reminders.',
    canonicalPath: '/login',
  });

  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [fieldErrors, setFieldErrors] = useState<{
    email?: string | null;
    password?: string | null;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = {
      email: validateEmail(email),
      password: validatePassword(password, false),
    };

    setFieldErrors(nextErrors);
    setFormError(null);

    if (nextErrors.email || nextErrors.password) {
      return;
    }

    setSubmitting(true);
    try {
      await login({ email, password });
      showToast('Signed in successfully.', 'success');
      const state = location.state as LocationState | null;
      const destination = state?.from?.pathname
        ? `${state.from.pathname}${state.from.search ?? ''}`
        : '/dashboard';
      navigate(destination, { replace: true });
    } catch (error) {
      setFormError(getAuthErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-stone-50 px-4 py-12">
      <div className="w-full max-w-md mx-auto">
        <div className="text-center mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xl font-display font-bold tracking-tight text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-md"
          >
            <CheckSquare className="w-5 h-5 text-blue-700" aria-hidden="true" />
            <span>TaskFlow</span>
          </Link>
          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-stone-900">
            Sign in to TaskFlow
          </h1>
          <p className="mt-1.5 text-sm text-stone-600">
            Enter your email and password to access your lists.
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs">
          {formError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-700" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: null }));
                }
              }}
              error={fieldErrors.email}
              maxLength={VALIDATION_LIMITS.EMAIL_MAX_LENGTH}
              disabled={submitting}
              required
            />

            <PasswordInput
              label="Password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: null }));
                }
              }}
              error={fieldErrors.password}
              disabled={submitting}
              required
            />

            <div className="pt-2">
              <Button type="submit" fullWidth size="lg" loading={submitting}>
                Sign In
              </Button>
            </div>
          </form>

          <p className="mt-6 text-center text-sm text-stone-600">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-medium text-blue-700 hover:text-blue-800 hover:underline underline-offset-4"
            >
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
