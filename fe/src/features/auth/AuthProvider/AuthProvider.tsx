import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AuthContext, type AuthContextValue } from '@/features/auth/AuthProvider/AuthContext';
import * as authApi from '@/features/auth/services/auth-api';
import type { AuthStatus, Session, User } from '@/features/auth/types';
import { setAccessToken } from '@/lib/access-token';
import { refreshSession, setSessionHandlers } from '@/lib/api-client';

type State = { status: AuthStatus; user: User | null };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading', user: null });

  const applySession = useCallback((session: Session) => {
    setAccessToken(session.accessToken);
    setState({ status: 'authenticated', user: session.user });
  }, []);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setState({ status: 'anonymous', user: null });
  }, []);

  useEffect(() => {
    setSessionHandlers({
      refresh: async () => {
        try {
          applySession(await authApi.refresh());
          return true;
        } catch {
          return false;
        }
      },
      onExpired: clearSession,
    });
    void refreshSession().then((restored) => {
      if (!restored) clearSession();
    });
    return () => setSessionHandlers(null);
  }, [applySession, clearSession]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      applySession(await authApi.login(email, password));
    },
    [applySession],
  );

  const signUp = useCallback(async (email: string, password: string) => {
    await authApi.register(email, password);
  }, []);

  const signOut = useCallback(async () => {
    await authApi.logout().catch(() => undefined);
    clearSession();
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({ status: state.status, user: state.user, signIn, signUp, signOut }),
    [state, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
