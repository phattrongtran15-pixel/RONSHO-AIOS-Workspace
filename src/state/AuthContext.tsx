import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
export interface SavedAnalysisItem { id: number; featureType: string; title: string; inputSummary: string; resultJson: string; createdAt: string; }
export interface AuthUser { uid: string; displayName: string; email: string; photoURL?: string | null; }
interface AuthContextValue { user: AuthUser | null; loading: boolean; authError: string | null; signInWithGoogle: () => Promise<void>; signOutUser: () => Promise<void>; authFetch: (input: string, init?: RequestInit) => Promise<Response>; }
const AuthContext = createContext<AuthContextValue | null>(null);
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const signInWithGoogle = useCallback(async () => { setAuthError(null); setUser({ uid: 'cloud-preview-user', displayName: 'Cloud Preview User', email: 'preview@local.invalid' }); }, []);
  const signOutUser = useCallback(async () => { setAuthError(null); setUser(null); }, []);
  const authFetch = useCallback(async (input: string, init: RequestInit = {}) => fetch(input, init), []);
  const value = useMemo(() => ({ user, loading: false, authError, signInWithGoogle, signOutUser, authFetch }), [user, authError, signInWithGoogle, signOutUser, authFetch]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
export function useAuth(): AuthContextValue { const ctx = useContext(AuthContext); if (!ctx) throw new Error('useAuth must be used inside AuthProvider'); return ctx; }
