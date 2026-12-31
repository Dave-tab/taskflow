import { FirebaseError } from 'firebase/app';

export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Invalid email or password.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/email-already-in-use':
        return 'Unable to create an account with this email. If you already have an account, please sign in.';
      case 'auth/weak-password':
        return 'Password is too weak. Please use at least 6 characters.';
      case 'auth/user-disabled':
        return 'This account has been disabled. Please contact support.';
      case 'auth/too-many-requests':
        return 'Too many unsuccessful attempts. Please wait a moment and try again.';
      case 'auth/network-request-failed':
        return 'Network error. Please check your internet connection and try again.';
      case 'auth/operation-not-allowed':
        return 'Email and password sign-in is not yet enabled for this Firebase project.';
      case 'auth/requires-recent-login':
        return 'Your session expired. Please sign in again to continue.';
      default:
        return 'Authentication failed. Please try again.';
    }
  }

  if (error instanceof Error) {
    let raw = error.message;
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed && typeof parsed.error === 'string') {
        raw = parsed.error;
      }
    } catch {
      // Not JSON-encoded FirestoreErrorInfo
    }
    const msg = raw.toLowerCase();
    if (msg.includes('network') || msg.includes('offline') || msg.includes('unavailable')) {
      return 'Unable to reach the server. Please check your internet connection and try again.';
    }
    if (msg.includes('missing or insufficient permissions') || msg.includes('permission_denied')) {
      return 'Your account authenticated, but Firestore blocked profile access. Check that firestore.rules are published and that App Check enforcement is not turned on for Firestore without a site key configured.';
    }
  }

  return 'Unable to complete your request. Please try again.';
}

export function getFriendlyDatabaseError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  let rawMessage = '';
  let code = '';

  if (error instanceof FirebaseError) {
    code = error.code;
    rawMessage = error.message;
  } else if (error instanceof Error) {
    rawMessage = error.message;
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed && typeof parsed.error === 'string') {
        rawMessage = parsed.error;
      }
    } catch {
      // Not JSON-encoded FirestoreErrorInfo
    }
  }

  const lower = rawMessage.toLowerCase();

  if (code === 'permission-denied' || lower.includes('missing or insufficient permissions') || lower.includes('permission_denied')) {
    return 'You do not have permission to perform this action.';
  }
  if (code === 'not-found' || lower.includes('no document to update') || lower.includes('not_found')) {
    return 'This item no longer exists or may have been deleted.';
  }
  if (code === 'unavailable' || lower.includes('offline') || lower.includes('network') || lower.includes('failed to get document')) {
    return 'Unable to reach the server. Please check your connection and try again.';
  }
  if (lower.includes('quota exceeded')) {
    return 'Database usage quota exceeded for today. Please try again later.';
  }

  return fallback;
}
