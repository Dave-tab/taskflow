import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckSquare, ListTodo, X } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { PasswordInput } from '../components/common/PasswordInput';
import { LIST_TEMPLATES } from '../data/listTemplates';
import { useAuth } from '../hooks/useAuth';
import { usePageSeo } from '../hooks/usePageSeo';
import { useToast } from '../hooks/useToast';
import { getAuthErrorMessage } from '../utils/errorMessages';
import {
  validateConfirmPassword,
  validateDisplayName,
  validateEmail,
  validatePassword,
  VALIDATION_LIMITS,
} from '../utils/validation';

export function RegisterPage() {
  usePageSeo({
    title: 'Create Account — TaskFlow',
    description:
      'Create a free private TaskFlow account to organize daily lists, reusable checklists, color-coded tasks, and .ics calendar reminders.',
    canonicalPath: '/register',
  });

  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const templateIdParam = searchParams.get('template');
  const selectedTemplate = useMemo(
    () => LIST_TEMPLATES.find((t) => t.id === templateIdParam) ?? null,
    [templateIdParam]
  );

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [includeDefaultStarters, setIncludeDefaultStarters] = useState(true);

  const [fieldErrors, setFieldErrors] = useState<{
    displayName?: string | null;
    email?: string | null;
    password?: string | null;
    confirmPassword?: string | null;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleClearTemplate = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('template');
    setSearchParams(next, { replace: true });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = {
      displayName: validateDisplayName(displayName),
      email: validateEmail(email),
      password: validatePassword(password, true),
      confirmPassword: validateConfirmPassword(password, confirmPassword),
    };

    setFieldErrors(nextErrors);
    setFormError(null);

    if (
      nextErrors.displayName ||
      nextErrors.email ||
      nextErrors.password ||
      nextErrors.confirmPassword
    ) {
      return;
    }

    setSubmitting(true);
    try {
      const result = await register(
        { displayName, email, password },
        selectedTemplate
          ? { templateId: selectedTemplate.id }
          : { includeDefaultStarters }
      );

      if (result.createdListId && selectedTemplate) {
        showToast(`Account created with "${selectedTemplate.label}" ready to use.`, 'success');
        navigate(`/lists/${result.createdListId}`, { replace: true });
      } else if (result.starterCount > 0) {
        showToast(
          `Account created with ${result.starterCount} starter checklists ready to customize.`,
          'success'
        );
        navigate('/dashboard', { replace: true });
      } else {
        showToast('Account created. Welcome to TaskFlow!', 'success');
        navigate('/dashboard', { replace: true });
      }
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
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-stone-600">
            Start organizing your personal lists and tasks.
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs">
          {selectedTemplate && (
            <div className="mb-5 flex items-start justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50/60 px-3.5 py-2.5 text-xs text-stone-800">
              <div className="flex items-start gap-2 min-w-0">
                <ListTodo className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-semibold text-stone-900">
                    Starting with: {selectedTemplate.label}
                  </p>
                  <p className="text-stone-600 mt-0.5">
                    {selectedTemplate.starterTasks.length > 0
                      ? `We’ll create this list with ${selectedTemplate.starterTasks.length} starter items ready for you.`
                      : 'We’ll create an empty list ready for your first task.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClearTemplate}
                aria-label="Remove selected starter template"
                className="p-0.5 rounded text-stone-500 hover:text-stone-900 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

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
              label="Full name"
              type="text"
              autoComplete="name"
              placeholder="Alex Rivera"
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (fieldErrors.displayName) {
                  setFieldErrors((prev) => ({ ...prev, displayName: null }));
                }
              }}
              error={fieldErrors.displayName}
              maxLength={VALIDATION_LIMITS.DISPLAY_NAME_MAX_LENGTH}
              disabled={submitting}
              required
            />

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
              autoComplete="new-password"
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: null }));
                }
              }}
              error={fieldErrors.password}
              hint="Must be at least 6 characters."
              disabled={submitting}
              required
            />

            <PasswordInput
              label="Confirm password"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((prev) => ({ ...prev, confirmPassword: null }));
                }
              }}
              error={fieldErrors.confirmPassword}
              disabled={submitting}
              required
            />

            {!selectedTemplate && (
              <label className="flex items-start gap-2.5 pt-1 text-xs text-stone-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeDefaultStarters}
                  onChange={(e) => setIncludeDefaultStarters(e.target.checked)}
                  disabled={submitting}
                  className="mt-0.5 rounded border-stone-300 text-blue-700 focus:ring-blue-700"
                />
                <span>
                  Include starter checklists (Daily Priorities, Trip Packing &amp; Weekly Review)
                </span>
              </label>
            )}

            <div className="pt-2">
              <Button type="submit" fullWidth size="lg" loading={submitting}>
                Create Account
              </Button>
            </div>
          </form>

          <p className="mt-6 text-center text-sm text-stone-600">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-medium text-blue-700 hover:text-blue-800 hover:underline underline-offset-4"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
