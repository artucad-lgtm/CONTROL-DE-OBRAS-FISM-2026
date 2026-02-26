import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { UserRole, Permisos } from '@/types/obras';

// Permisos por rol
const permisosRol: Record<UserRole, Permisos> = {
  administrador: {
    cargarExcel: true,
    verObras: true,
    verDashboards: true,
    descargarPDF: true,
    editarAnticipo: true,
    verFinanciero: true,
  },
  presidente: {
    cargarExcel: false,
    verObras: true,
    verDashboards: true,
    descargarPDF: true,
    editarAnticipo: false,
    verFinanciero: true,
  },
  codesol: {
    cargarExcel: false,
    verObras: true,
    verDashboards: true,
    descargarPDF: true,
    editarAnticipo: false,
    verFinanciero: true,
  },
  tesoreria: {
    cargarExcel: false,
    verObras: false,
    verDashboards: false,
    descargarPDF: true,
    editarAnticipo: false,
    verFinanciero: true,
  },
};

interface AuthContextType {
  user: User | null;
  session: Session | null;
  role: UserRole | null;
  permisos: Permisos | null;
  isLoading: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  requestAccess: (email: string, fullName: string, requestedRole: UserRole) => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch user role from database
  const fetchUserRole = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .single();

      if (error) {
        console.error('Error fetching role:', error);
        return null;
      }

      return data?.role as UserRole;
    } catch (err) {
      console.error('Error in fetchUserRole:', err);
      return null;
    }
  }, []);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        // Defer role fetch with setTimeout
        if (session?.user) {
          setTimeout(() => {
            fetchUserRole(session.user.id).then(userRole => {
              setRole(userRole);
              setIsLoading(false);
            });
          }, 0);
        } else {
          setRole(null);
          setIsLoading(false);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        fetchUserRole(session.user.id).then(userRole => {
          setRole(userRole);
          setIsLoading(false);
        });
      } else {
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchUserRole]);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return { error };
    } catch (err) {
      return { error: err as Error };
    }
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setRole(null);
  }, []);

  const requestAccess = useCallback(async (email: string, fullName: string, requestedRole: UserRole) => {
    try {
      // Insert access request - cast to any to work around type generation timing
      const { error: insertError } = await supabase
        .from('access_requests')
        .insert({
          email,
          full_name: fullName,
          requested_role: requestedRole as any,
          status: 'pending'
        } as any);

      if (insertError) {
        if (insertError.code === '23505') {
          return { error: new Error('Ya existe una solicitud con este correo electrónico') };
        }
        return { error: insertError };
      }

      // Call edge function to notify admin
      const { error: notifyError } = await supabase.functions.invoke('send-access-request', {
        body: { email, fullName, requestedRole }
      });

      if (notifyError) {
        console.error('Error notifying admin:', notifyError);
        // Don't return error - request was saved, notification can be retried
      }

      return { error: null };
    } catch (err) {
      return { error: err as Error };
    }
  }, []);

  const permisos = role ? permisosRol[role] : null;
  const isAdmin = role === 'administrador';

  return (
    <AuthContext.Provider value={{
      user,
      session,
      role,
      permisos,
      isLoading,
      isAdmin,
      signIn,
      signOut,
      requestAccess,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
