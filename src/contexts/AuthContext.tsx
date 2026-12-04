import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type JSX,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface UserProfile {
  id: string;
  email: string;
  normalized_email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: string;
  created_at: string;
}

export interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  credits: number | null;
  loading: boolean;
  refreshCredits: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const PROFILE_COLUMNS = 'id, email, normalized_email, full_name, avatar_url, role, created_at';

export function AuthProvider({ children }: { children: ReactNode }): JSX.Element {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [credits, setCredits] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  const mountedRef = useRef<boolean>(true);
  const sessionRef = useRef<Session | null>(null);
  const userDataRequestIdRef = useRef<number>(0);
  const creditsRequestIdRef = useRef<number>(0);

  const updateSession = useCallback((nextSession: Session | null) => {
    sessionRef.current = nextSession;
    setSession(nextSession);
  }, []);

  const clearUserData = useCallback(() => {
    userDataRequestIdRef.current += 1;
    creditsRequestIdRef.current += 1;
    setProfile(null);
    setCredits(null);
  }, []);

  const loadUserData = useCallback(async (userId: string) => {
    if (!isSupabaseConfigured) {
      return;
    }

    const requestId = ++userDataRequestIdRef.current;
    const creditsRequestId = ++creditsRequestIdRef.current;

    const [profileResult, walletResult] = await Promise.allSettled([
      supabase
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .eq('id', userId)
        .maybeSingle(),
      supabase
        .from('credit_wallets')
        .select('balance')
        .eq('user_id', userId)
        .maybeSingle(),
    ]);

    if (!mountedRef.current || userDataRequestIdRef.current !== requestId) {
      return;
    }

    if (profileResult.status === 'fulfilled') {
      const { data, error } = profileResult.value;
      if (error) {
        console.error('Erro ao carregar perfil do usuário:', error.message);
        setProfile(null);
      } else {
        setProfile((data as UserProfile | null) ?? null);
      }
    } else {
      console.error('Erro inesperado ao carregar perfil:', profileResult.reason);
      setProfile(null);
    }

    if (creditsRequestIdRef.current === creditsRequestId) {
      if (walletResult.status === 'fulfilled') {
        const { data, error } = walletResult.value;
        if (error) {
          console.error('Erro ao carregar carteira de créditos:', error.message);
          setCredits(null);
        } else {
          setCredits(typeof data?.balance === 'number' ? data.balance : null);
        }
      } else {
        console.error('Erro inesperado ao carregar carteira de créditos:', walletResult.reason);
        setCredits(null);
      }
    }
  }, []);

  const refreshCredits = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setCredits(null);
      return;
    }

    const userId = sessionRef.current?.user?.id;
    if (!userId) {
      setCredits(null);
      return;
    }

    const requestId = ++creditsRequestIdRef.current;

    try {
      const { data, error } = await supabase
        .from('credit_wallets')
        .select('balance')
        .eq('user_id', userId)
        .maybeSingle();

      if (!mountedRef.current || creditsRequestIdRef.current !== requestId) {
        return;
      }

      if (error) {
        console.error('Erro ao atualizar créditos:', error.message);
        return;
      }

      setCredits(typeof data?.balance === 'number' ? data.balance : null);
    } catch (error) {
      console.error('Erro inesperado ao atualizar créditos:', error);
    }
  }, []);

  const signOut = useCallback(async () => {
    userDataRequestIdRef.current += 1;
    creditsRequestIdRef.current += 1;

    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase.auth.signOut();
        if (error) {
          console.error('Erro ao sair da conta:', error.message);
        }
      }
    } catch (error) {
      console.error('Erro inesperado ao sair da conta:', error);
    } finally {
      if (mountedRef.current) {
        updateSession(null);
        setProfile(null);
        setCredits(null);
        setLoading(false);
      }
    }
  }, [updateSession]);

  useEffect(() => {
    mountedRef.current = true;

    if (!isSupabaseConfigured) {
      setLoading(false);
      return () => {
        mountedRef.current = false;
      };
    }

    let active = true;
    const scheduledTimers = new Set<number>();

    const initializeAuth = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!active) return;

        if (error) {
          console.error('Erro ao recuperar sessão inicial:', error.message);
          updateSession(null);
          clearUserData();
          return;
        }

        const initialSession = data.session ?? null;
        updateSession(initialSession);

        if (initialSession?.user) {
          await loadUserData(initialSession.user.id);
        } else {
          clearUserData();
        }
      } catch (error) {
        console.error('Erro inesperado ao inicializar autenticação:', error);
        if (active) {
          updateSession(null);
          clearUserData();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active || event === 'INITIAL_SESSION') {
        return;
      }

      updateSession(nextSession ?? null);

      if (!nextSession?.user) {
        clearUserData();
        setLoading(false);
        return;
      }

      const userId = nextSession.user.id;
      const timerId = window.setTimeout(() => {
        scheduledTimers.delete(timerId);
        if (!active) return;

        void loadUserData(userId).finally(() => {
          if (active) {
            setLoading(false);
          }
        });
      }, 0);

      scheduledTimers.add(timerId);
    });

    return () => {
      active = false;
      mountedRef.current = false;
      scheduledTimers.forEach((timerId) => window.clearTimeout(timerId));
      scheduledTimers.clear();
      subscription.unsubscribe();
    };
  }, [clearUserData, loadUserData, updateSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      credits,
      loading,
      refreshCredits,
      signOut,
    }),
    [session, profile, credits, loading, refreshCredits, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider.');
  }
  return context;
}
