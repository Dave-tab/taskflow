import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { LoginCredentials, RegisterCredentials, UserProfile } from '../types/auth';
import { sanitizeText, VALIDATION_LIMITS } from '../utils/validation';
import { auth, db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreError';

export function subscribeToAuthChanges(callback: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) {
      return null;
    }
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

async function createUserProfileDocument(user: User, displayName: string): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const cleanName = sanitizeText(displayName, VALIDATION_LIMITS.DISPLAY_NAME_MAX_LENGTH);
  const cleanEmail = sanitizeText(user.email ?? '', VALIDATION_LIMITS.EMAIL_MAX_LENGTH);

  try {
    const userRef = doc(db, 'users', user.uid);
    await setDoc(userRef, {
      uid: user.uid,
      email: cleanEmail,
      displayName: cleanName,
      createdAt: serverTimestamp(),
    });
    const createdSnap = await getDoc(userRef);
    return (createdSnap.data() as UserProfile) ?? {
      uid: user.uid,
      email: cleanEmail,
      displayName: cleanName,
      createdAt: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function registerUser({
  displayName,
  email,
  password,
}: RegisterCredentials): Promise<{ user: User; profile: UserProfile }> {
  const cleanName = sanitizeText(displayName, VALIDATION_LIMITS.DISPLAY_NAME_MAX_LENGTH);
  const cleanEmail = sanitizeText(email, VALIDATION_LIMITS.EMAIL_MAX_LENGTH);

  const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  await updateProfile(credential.user, { displayName: cleanName });

  const profile = await createUserProfileDocument(credential.user, cleanName);
  return { user: credential.user, profile };
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const existingProfile = await fetchUserProfile(user.uid);
  if (existingProfile) {
    return existingProfile;
  }

  const fallbackName =
    user.displayName?.trim() ||
    user.email?.split('@')[0] ||
    'TaskFlow User';
  return createUserProfileDocument(user, fallbackName);
}

export async function loginUser({
  email,
  password,
}: LoginCredentials): Promise<{ user: User; profile: UserProfile | null }> {
  const cleanEmail = sanitizeText(email, VALIDATION_LIMITS.EMAIL_MAX_LENGTH);
  const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);

  // Only create profile if missing (never duplicate or overwrite existing profile)
  const profile = await ensureUserProfile(credential.user);

  return { user: credential.user, profile };
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}
