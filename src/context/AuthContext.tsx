import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { Session, Role } from '@/types';
import { supabase } from '@/lib/supabase';

interface AuthContextType {
  session: Session | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  refreshSession: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const PROFILE_TIMEOUT_MS = 3000;

  /** Sesión mínima desde el user de Supabase (para no bloquear login). */
  const sessionFromUser = (userId: string, email: string, name?: string | null): Session => ({
    userId,
    email: email || '',
    fullName: name || email?.split('@')[0] || 'Usuario',
    role: 'USER',
  });

  /** Obtiene perfil de la tabla profiles con timeout para no colgar. */
  const fetchProfile = async (userId: string, email: string): Promise<Session | null> => {
    const fetchPromise = (async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single();

        if (error && error.code !== 'PGRST116') {
          console.error('Error fetching profile:', error);
          return sessionFromUser(userId, email);
        }

        const roleFromDB = data?.role;
        const appRole = (roleFromDB === 'PLAYER' ? 'USER' : roleFromDB || 'USER') as Role;

        return {
          userId,
          email,
          fullName: data?.name || email.split('@')[0],
          role: appRole,
        } as Session;
      } catch (err) {
        console.error('Unexpected error fetching profile:', err);
        return sessionFromUser(userId, email);
      }
    })();

    const timeoutPromise = new Promise<Session | null>((resolve) => {
      setTimeout(() => resolve(sessionFromUser(userId, email)), PROFILE_TIMEOUT_MS);
    });

    return Promise.race([fetchPromise, timeoutPromise]);
  };

  const INIT_LOAD_TIMEOUT_MS = 2500;

  useEffect(() => {
    let mounted = true;

    const initSession = async () => {
      try {
        const { data: { session: supSession } } = await supabase.auth.getSession();
        if (!mounted) return;
        if (supSession?.user) {
          const email = supSession.user.email ?? '';
          setSession(sessionFromUser(supSession.user.id, email, supSession.user.user_metadata?.name));
          setLoading(false);
          const profile = await fetchProfile(supSession.user.id, email);
          if (mounted && profile) setSession(profile);
        } else {
          setLoading(false);
        }
      } catch (error) {
        console.error('Session init error:', error);
        if (mounted) setLoading(false);
      }
    };
    initSession();

    const timer = setTimeout(() => {
      if (mounted) setLoading(false);
    }, INIT_LOAD_TIMEOUT_MS);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, supSession) => {
      if (!mounted) return;
      if (supSession?.user) {
        const email = supSession.user.email ?? '';
        setSession(sessionFromUser(supSession.user.id, email, supSession.user.user_metadata?.name));
        setLoading(false);
        const profile = await fetchProfile(supSession.user.id, email);
        if (mounted && profile) setSession(profile);
      } else {
        setSession(null);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setSession(null);
  };

  const refreshSession = async () => {
    const { data: { session: supSession } } = await supabase.auth.getSession();
    if (supSession?.user) {
      const profile = await fetchProfile(supSession.user.id, supSession.user.email!);
      setSession(profile);
    }
  };

  return (
    <AuthContext.Provider value={{ session, loading, login, logout, refreshSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
