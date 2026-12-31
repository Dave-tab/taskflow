import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { LIST_TEMPLATES } from '../data/listTemplates';
import {
  ensureUserProfile,
  loginUser,
  logoutUser,
  registerUser,
  subscribeToAuthChanges,
} from '../services/authService';
import { createListWithTasks } from '../services/listService';
import type { LoginCredentials, RegisterCredentials, UserProfile } from '../types/auth';
import type { ListRecurrence } from '../types/list';

export interface RegisterOptions {
  templateId?: string | null;
  includeDefaultStarters?: boolean;
}

export interface RegisterResult {
  createdListId: string | null;
  starterCount: number;
}

export interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAuthenticated: boolean;
  displayName: string;
  register: (credentials: RegisterCredentials, options?: RegisterOptions) => Promise<RegisterResult>;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

const DEFAULT_STARTER_IDS = ['daily', 'packing', 'weekly'];

function getTemplateRecurrence(templateId: string): ListRecurrence | undefined {
  if (templateId === 'daily') return 'daily';
  if (templateId === 'weekly') return 'weekly';
  return undefined;
}

async function seedStarterLists(uid: string, options?: RegisterOptions): Promise<RegisterResult> {
  if (options?.templateId) {
    const selected = LIST_TEMPLATES.find((t) => t.id === options.templateId);
    if (selected) {
      const listName = selected.defaultName || selected.label;
      const listId = await createListWithTasks(uid, listName, selected.starterTasks, {
        recurrence: getTemplateRecurrence(selected.id),
        pinned: selected.id === 'daily',
      });
      return { createdListId: listId, starterCount: 1 };
    }
  }

  if (options?.includeDefaultStarters) {
    const templates = LIST_TEMPLATES.filter((t) => DEFAULT_STARTER_IDS.includes(t.id));
    await Promise.all(
      templates.map((template) =>
        createListWithTasks(uid, template.defaultName || template.label, template.starterTasks, {
          recurrence: getTemplateRecurrence(template.id),
          pinned: template.id === 'daily',
        })
      )
    );
    return { createdListId: null, starterCount: templates.length };
  }

  return { createdListId: null, starterCount: 0 };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const registeringRef = useRef(false);
  const authRequestIdRef = useRef(0);

  useEffect(() => {
    let active = true;

    const unsubscribe = subscribeToAuthChanges((firebaseUser) => {
      if (!active) return;

      // Wait until register() finishes creating the profile and starter lists
      // so PublicRoute never redirects before displayName and profile exist.
      if (registeringRef.current) {
        return;
      }

      const requestId = ++authRequestIdRef.current;

      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setAuthReady(true);
        return;
      }

      ensureUserProfile(firebaseUser)
        .then((fetchedProfile) => {
          if (!active || requestId !== authRequestIdRef.current || registeringRef.current) return;
          setUser(firebaseUser);
          setProfile(fetchedProfile);
          setAuthReady(true);
        })
        .catch(() => {
          if (!active || requestId !== authRequestIdRef.current || registeringRef.current) return;
          setUser(firebaseUser);
          setProfile(null);
          setAuthReady(true);
        });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const register = useCallback(
    async (
      credentials: RegisterCredentials,
      options?: RegisterOptions
    ): Promise<RegisterResult> => {
      registeringRef.current = true;
      authRequestIdRef.current += 1;
      try {
        const result = await registerUser(credentials);
        let starterResult: RegisterResult = { createdListId: null, starterCount: 0 };

        // Seed starter list(s) before releasing auth state so PublicRoute never races the redirect
        try {
          starterResult = await seedStarterLists(result.user.uid, options);
        } catch {
          // Account and profile creation succeeded; keep registration flowing to /dashboard even if seeding fails
        }

        setUser(result.user);
        setProfile(result.profile);
        setAuthReady(true);
        return starterResult;
      } catch (error) {
        setUser(null);
        setProfile(null);
        setAuthReady(true);
        throw error;
      } finally {
        registeringRef.current = false;
      }
    },
    []
  );

  const login = useCallback(async (credentials: LoginCredentials) => {
    authRequestIdRef.current += 1;
    const result = await loginUser(credentials);
    setUser(result.user);
    setProfile(result.profile);
    setAuthReady(true);
  }, []);

  const logout = useCallback(async () => {
    authRequestIdRef.current += 1;
    await logoutUser();
    setUser(null);
    setProfile(null);
  }, []);

  const displayName = useMemo(() => {
    if (profile?.displayName?.trim()) {
      return profile.displayName.trim();
    }
    if (user?.displayName?.trim()) {
      return user.displayName.trim();
    }
    if (user?.email) {
      return user.email.split('@')[0];
    }
    return 'Account';
  }, [profile, user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authReady,
      isAuthenticated: Boolean(user),
      displayName,
      register,
      login,
      logout,
    }),
    [user, profile, authReady, displayName, register, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
