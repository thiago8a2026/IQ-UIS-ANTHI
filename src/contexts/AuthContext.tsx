import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { APP_CONFIG } from '../config/appConfig';
import { auth, googleProvider, isFirebaseConfigured } from '../config/firebaseConfig';
import { fetchUserProfile, saveStudentProfile } from '../services/communityService';
import type { StudentProfile } from '../types';

interface AuthContextValue {
  user: StudentProfile | null;
  authReady: boolean;
  isDemoMode: boolean;
  signInWithGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (name: string, email: string, password: string) => Promise<void>;
  signInDemo: (name: string, semester: number, isAdmin?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  updateStudentProfile: (input: {
    displayName: string;
    semester: number;
    strongSubjects: string[];
    bio: string;
  }) => Promise<StudentProfile>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_SESSION_KEY = 'iq-uis-demo-user-v1';

async function hydrateProfile(firebaseUser: User): Promise<StudentProfile> {
  const email = firebaseUser.email ?? '';
  const isAdmin =
    firebaseUser.emailVerified && email.toLowerCase() === APP_CONFIG.ADMIN_EMAIL.toLowerCase();

  try {
    const existing = await fetchUserProfile(firebaseUser.uid);
    if (existing) {
      return { ...existing, email: existing.email ?? email, isAdmin };
    }
  } catch {
    // Profile doc may not exist yet or permission error on first login
  }

  const fallbackName = (firebaseUser.displayName || email.split('@')[0] || 'Estudiante UIS').slice(
    0,
    80
  );
  return {
    uid: firebaseUser.uid,
    email,
    displayName: fallbackName.length >= 2 ? fallbackName : 'Estudiante UIS',
    semester: 4,
    strongSubjects: [],
    bio: '',
    isAdmin,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<StudentProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      try {
        const raw = localStorage.getItem(DEMO_SESSION_KEY);
        if (raw) setUser(JSON.parse(raw) as StudentProfile);
      } catch {
        // ignore
      }
      setAuthReady(true);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setAuthReady(true);
        return;
      }
      const prof = await hydrateProfile(fbUser);
      setUser(prof);
      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!auth || !googleProvider) {
      throw new Error('Firebase no está configurado. Usa el acceso demo local.');
    }
    const cred = await signInWithPopup(auth, googleProvider);
    const prof = await hydrateProfile(cred.user);
    setUser(prof);
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase no está configurado.');
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const prof = await hydrateProfile(cred.user);
    setUser(prof);
  }, []);

  const registerEmail = useCallback(async (name: string, email: string, password: string) => {
    if (!auth) throw new Error('Firebase no está configurado.');
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim().length >= 2) {
      await updateProfile(cred.user, { displayName: name.trim().slice(0, 80) });
    }
    const prof = await hydrateProfile(cred.user);
    setUser(prof);
  }, []);

  const signInDemo = useCallback(async (name: string, semester: number, isAdmin = false) => {
    const safeName = (name.trim() || 'Estudiante Demo').slice(0, 80);
    const demoUser: StudentProfile = {
      uid: isAdmin ? 'demo-admin-1' : 'demo-student-1',
      email: isAdmin ? APP_CONFIG.ADMIN_EMAIL : 'estudiante.demo@uis.edu.co',
      displayName: safeName,
      semester: Math.min(10, Math.max(1, semester)),
      strongSubjects: ['Balance de Materia y Energía', 'Termodinámica I'],
      bio: 'Perfil local de demostración.',
      isAdmin,
    };
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
  }, []);

  const logout = useCallback(async () => {
    if (!isFirebaseConfigured || !auth) {
      localStorage.removeItem(DEMO_SESSION_KEY);
      setUser(null);
      return;
    }
    await signOut(auth);
    setUser(null);
  }, []);

  const updateStudentProfile = useCallback(
    async (input: {
      displayName: string;
      semester: number;
      strongSubjects: string[];
      bio: string;
    }) => {
      if (!user) throw new Error('Debes iniciar sesión para editar tu perfil.');
      const saved = await saveStudentProfile(user.uid, user.email ?? '', input);
      const merged: StudentProfile = { ...saved, isAdmin: user.isAdmin };
      setUser(merged);
      if (!isFirebaseConfigured) {
        localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(merged));
      }
      return merged;
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isDemoMode: !isFirebaseConfigured,
        signInWithGoogle,
        signInEmail,
        registerEmail,
        signInDemo,
        logout,
        updateStudentProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider.');
  return ctx;
}
