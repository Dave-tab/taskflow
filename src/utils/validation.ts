// Constraints synchronized directly with firebase-blueprint.json and firestore.rules
export const VALIDATION_LIMITS = {
  ID_MIN_LENGTH: 1,
  ID_MAX_LENGTH: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DISPLAY_NAME_MIN_LENGTH: 1,
  DISPLAY_NAME_MAX_LENGTH: 80,
  EMAIL_MIN_LENGTH: 3,
  EMAIL_MAX_LENGTH: 254,
  PASSWORD_MIN_LENGTH: 6,
  PASSWORD_MAX_LENGTH: 128,
  LIST_NAME_MIN_LENGTH: 1,
  LIST_NAME_MAX_LENGTH: 100,
  TASK_TEXT_MIN_LENGTH: 1,
  TASK_TEXT_MAX_LENGTH: 500,
  TASK_NOTES_MAX_LENGTH: 500,
  DUE_DATE_MAX_LENGTH: 32,
  DUE_DATE_PATTERN: /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/,
  PRIORITIES: ['low', 'medium', 'high'] as const,
  RECURRENCES: ['none', 'daily', 'weekly'] as const,
  TASK_COLORS: ['default', 'blue', 'emerald', 'amber', 'rose', 'violet', 'slate'] as const,
} as const;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidFirestoreId(value: string): boolean {
  return (
    typeof value === 'string' &&
    value.length >= VALIDATION_LIMITS.ID_MIN_LENGTH &&
    value.length <= VALIDATION_LIMITS.ID_MAX_LENGTH &&
    VALIDATION_LIMITS.ID_PATTERN.test(value)
  );
}

export function validateDisplayName(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length < VALIDATION_LIMITS.DISPLAY_NAME_MIN_LENGTH) {
    return 'Please enter your full name.';
  }
  if (trimmed.length > VALIDATION_LIMITS.DISPLAY_NAME_MAX_LENGTH) {
    return `Name must be ${VALIDATION_LIMITS.DISPLAY_NAME_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

export function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Please enter your email address.';
  }
  if (trimmed.length > VALIDATION_LIMITS.EMAIL_MAX_LENGTH || !EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validatePassword(value: string, isRegistration = false): string | null {
  if (!value) {
    return 'Please enter your password.';
  }
  if (isRegistration && value.length < VALIDATION_LIMITS.PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${VALIDATION_LIMITS.PASSWORD_MIN_LENGTH} characters.`;
  }
  if (value.length > VALIDATION_LIMITS.PASSWORD_MAX_LENGTH) {
    return `Password must be ${VALIDATION_LIMITS.PASSWORD_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

export function validateConfirmPassword(password: string, confirmPassword: string): string | null {
  if (!confirmPassword) {
    return 'Please confirm your password.';
  }
  if (password !== confirmPassword) {
    return 'Passwords do not match.';
  }
  return null;
}

export function validateListName(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length < VALIDATION_LIMITS.LIST_NAME_MIN_LENGTH) {
    return 'Please enter a list name.';
  }
  if (trimmed.length > VALIDATION_LIMITS.LIST_NAME_MAX_LENGTH) {
    return `List name must be ${VALIDATION_LIMITS.LIST_NAME_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

export function validateTaskText(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length < VALIDATION_LIMITS.TASK_TEXT_MIN_LENGTH) {
    return 'Please enter a task description.';
  }
  if (trimmed.length > VALIDATION_LIMITS.TASK_TEXT_MAX_LENGTH) {
    return `Task description must be ${VALIDATION_LIMITS.TASK_TEXT_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

export function validateTaskNotes(value: string): string | null {
  if (value.length > VALIDATION_LIMITS.TASK_NOTES_MAX_LENGTH) {
    return `Notes must be ${VALIDATION_LIMITS.TASK_NOTES_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

export function validateDueDate(value: string | null | undefined): string | null {
  if (!value) return null;
  if (
    value.length > VALIDATION_LIMITS.DUE_DATE_MAX_LENGTH ||
    !VALIDATION_LIMITS.DUE_DATE_PATTERN.test(value)
  ) {
    return 'Please choose a valid date or date and time.';
  }
  return null;
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}
