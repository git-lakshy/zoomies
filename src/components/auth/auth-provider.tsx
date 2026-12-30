import type { Session } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  authErrorMessage,
  fetchMyProfile,
  signInStudent,
  signOutStudent,
  signUpStudent,
  type SignUpInput,
  type SignUpResult,
} from '@/lib/auth';
import { api, setSignedIn } from '@/lib/api';
import { clearAlerts, pushToken } from '@/lib/notify';
import { previewProfile } from '@/lib/preview';
import { getSupabaseClient, supabaseConfig } from '@/lib/supabase';
import type { StudentProfile } from '@/types/domain';

interface ProfileState {
  userId: string | null;
  profile: StudentProfile | null;
  error: string | null;
}

interface AuthContextValue {
  session: Session | null;
  isLoading: boolean;
  isConfigured: boolean;
  /** Signed out and looking around with sample rides. */
  isPreview: boolean;
  /** The signed-in student, or the sample student in the preview. */
  profile: StudentProfile | null;
  isProfileLoading: boolean;
  profileError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<StudentProfile | null>;
}

const EMPTY_PROFILE_STATE: ProfileState = {
  userId: null,
  profile: null,
  error: null,
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<Session | null>(null);
  const [sample, setSample] = useState(previewProfile);
  const [isLoading, setIsLoading] = useState(supabaseConfig.isConfigured);
  const [profileState, setProfileState] = useState<ProfileState>(EMPTY_PROFILE_STATE);

  // The backend is chosen before the render that uses it.
  const setSession = useCallback((next: Session | null) => {
    setSignedIn(next !== null);
    setSessionState(next);
  }, []);

  useEffect(() => {
    const client = getSupabaseClient();

    if (!client) {
      return;
    }

    let mounted = true;

    client.auth
      .getSession()
      .then(({ data }) => {
        if (mounted) {
          setSession(data.session);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setIsLoading(false);
        }
      });

    const { data } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setIsLoading(false);
    });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, [setSession]);

  const sessionUserId = session?.user.id ?? null;

  // Load the profile whenever the signed-in user changes (including after a
  // cold start where the session is restored from AsyncStorage). State is only
  // set from async callbacks so the effect stays lint-clean.
  useEffect(() => {
    if (!sessionUserId) {
      return;
    }

    let cancelled = false;

    fetchMyProfile(sessionUserId)
      .then((next) => {
        if (!cancelled) {
          setProfileState({ userId: sessionUserId, profile: next, error: null });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setProfileState({
            userId: sessionUserId,
            profile: null,
            error: authErrorMessage(error),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sessionUserId]);

  const refreshProfile = useCallback(async () => {
    if (!sessionUserId) {
      const next = previewProfile();
      setSample(next);
      return next;
    }

    try {
      const next = await fetchMyProfile(sessionUserId);
      setProfileState({ userId: sessionUserId, profile: next, error: null });
      return next;
    } catch (error) {
      setProfileState({
        userId: sessionUserId,
        profile: null,
        error: authErrorMessage(error),
      });
      throw error;
    }
  }, [sessionUserId]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const nextSession = await signInStudent(email, password);
      setSession(nextSession);
    },
    [setSession],
  );

  const signUp = useCallback(async (input: SignUpInput) => {
    return signUpStudent(input);
  }, []);

  const signOut = useCallback(async () => {
    // While the session still exists: forget this phone, so the next person here gets no alerts.
    const token = await pushToken().catch(() => null);
    if (token) {
      await api()
        .dropPushToken(token)
        .catch(() => undefined);
    }
    await signOutStudent();
    clearAlerts().catch(() => undefined);
    setSession(null);
    setProfileState(EMPTY_PROFILE_STATE);
  }, [setSession]);

  const hasFreshProfile = sessionUserId !== null && profileState.userId === sessionUserId;
  const isPreview = !session && !isLoading;
  const profile = isPreview ? sample : hasFreshProfile ? profileState.profile : null;
  const profileError = hasFreshProfile ? profileState.error : null;
  const isProfileLoading = sessionUserId !== null && !hasFreshProfile;

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isLoading,
      isConfigured: supabaseConfig.isConfigured,
      isPreview,
      profile,
      isProfileLoading,
      profileError,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    }),
    [
      session,
      isLoading,
      isPreview,
      profile,
      isProfileLoading,
      profileError,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }

  return value;
}
