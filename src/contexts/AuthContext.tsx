import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  ensureBootstrappedAdminDoc,
  ensureInitialClinicData,
  getAdminProfile,
  getPatientProfile,
  getUserProfile,
  upsertPatientOnRegister,
} from '../services/clinicRepository';
import type { AdminProfile, PatientProfile, UserRole } from '../types/clinic';

const BOOTSTRAPPED_ADMIN_EMAIL = 'sigitrmdni88@gmail.com';

interface AuthContextValue {
  firebaseUser: User | null;
  authReady: boolean;
  role: UserRole | null;
  patientProfile: PatientProfile | null;
  adminProfile: AdminProfile | null;
  loginWithEmail: (email: string, password: string, portal: 'patient' | 'admin') => Promise<UserRole>;
  registerPatientWithEmail: (input: {
    fullName: string;
    email: string;
    password: string;
    phone: string;
    gender: 'Laki-laki' | 'Perempuan' | 'Belum ditentukan';
  }) => Promise<void>;
  loginWithGoogle: (portal: 'patient' | 'admin') => Promise<UserRole>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function translateAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau kata sandi tidak sesuai.';
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar. Silakan masuk melalui halaman Login.';
    case 'auth/weak-password':
      return 'Kata sandi minimal 6 karakter.';
    case 'auth/invalid-email':
      return 'Format email tidak valid.';
    case 'auth/operation-not-allowed':
      return 'Metode login Email/Password belum diaktifkan di Firebase Console (Authentication → Sign-in method). Anda dapat langsung menggunakan "Masuk dengan Google" atau mengaktifkannya di Firebase Console.';
    case 'auth/popup-closed-by-user':
      return 'Jendela masuk Google ditutup sebelum selesai.';
    default:
      return error instanceof Error ? error.message : 'Terjadi kesalahan autentikasi.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [patientProfile, setPatientProfile] = useState<PatientProfile | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);

  const hydrateUserSession = useCallback(async (user: User | null): Promise<UserRole | null> => {
    if (!user) {
      setRole(null);
      setPatientProfile(null);
      setAdminProfile(null);
      return null;
    }

    const isBootstrappedAdmin =
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL && user.emailVerified;

    if (isBootstrappedAdmin) {
      await ensureBootstrappedAdminDoc({
        uid: user.uid,
        email: user.email || BOOTSTRAPPED_ADMIN_EMAIL,
        fullName: user.displayName || 'Sigit (Admin Klinik)',
      });
      await ensureInitialClinicData();
      const adminDoc = await getAdminProfile(user.uid);
      setRole('admin');
      setAdminProfile(adminDoc);
      setPatientProfile(null);
      return 'admin';
    }

    const adminDoc = await getAdminProfile(user.uid);
    if (adminDoc) {
      await ensureInitialClinicData();
      setRole('admin');
      setAdminProfile(adminDoc);
      setPatientProfile(null);
      return 'admin';
    }

    const userDoc = await getUserProfile(user.uid);
    if (userDoc?.role === 'admin') {
      setRole('admin');
      setAdminProfile(adminDoc);
      return 'admin';
    }

    let patientDoc = await getPatientProfile(user.uid);
    if (!patientDoc) {
      await upsertPatientOnRegister({
        uid: user.uid,
        email: user.email || '',
        fullName: user.displayName || 'Pasien Media Bekam',
        phone: '',
        gender: 'Belum ditentukan',
      });
      patientDoc = await getPatientProfile(user.uid);
    }

    setRole('patient');
    setPatientProfile(patientDoc);
    setAdminProfile(null);
    return 'patient';
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      try {
        await hydrateUserSession(user);
      } catch (err) {
        console.error('Error hydrating auth session:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [hydrateUserSession]);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await hydrateUserSession(auth.currentUser);
    }
  }, [hydrateUserSession]);

  const loginWithEmail = useCallback(
    async (email: string, password: string, portal: 'patient' | 'admin'): Promise<UserRole> => {
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const resolvedRole = await hydrateUserSession(cred.user);
        if (portal === 'admin' && resolvedRole !== 'admin') {
          await signOut(auth);
          throw new Error(
            'Akses ditolak. Akun ini terdaftar sebagai Pasien dan tidak memiliki hak akses Admin.'
          );
        }
        return resolvedRole ?? 'patient';
      } catch (error) {
        if (error instanceof Error && error.message.includes('Akses ditolak')) {
          throw error;
        }
        throw new Error(translateAuthError(error));
      }
    },
    [hydrateUserSession]
  );

  const registerPatientWithEmail = useCallback(
    async (input: {
      fullName: string;
      email: string;
      password: string;
      phone: string;
      gender: 'Laki-laki' | 'Perempuan' | 'Belum ditentukan';
    }) => {
      try {
        const cred = await createUserWithEmailAndPassword(
          auth,
          input.email.trim(),
          input.password
        );
        await updateProfile(cred.user, { displayName: input.fullName.trim() });
        await upsertPatientOnRegister({
          uid: cred.user.uid,
          email: input.email.trim(),
          fullName: input.fullName.trim(),
          phone: input.phone.trim(),
          gender: input.gender,
        });
        await hydrateUserSession(cred.user);
      } catch (error) {
        throw new Error(translateAuthError(error));
      }
    },
    [hydrateUserSession]
  );

  const loginWithGoogle = useCallback(
    async (portal: 'patient' | 'admin'): Promise<UserRole> => {
      try {
        const provider = new GoogleAuthProvider();
        const cred = await signInWithPopup(auth, provider);
        const resolvedRole = await hydrateUserSession(cred.user);
        if (portal === 'admin' && resolvedRole !== 'admin') {
          await signOut(auth);
          throw new Error(
            'Akses ditolak. Akun Google ini tidak terdaftar sebagai Admin Klinik.'
          );
        }
        return resolvedRole ?? 'patient';
      } catch (error) {
        if (error instanceof Error && error.message.includes('Akses ditolak')) {
          throw error;
        }
        throw new Error(translateAuthError(error));
      }
    },
    [hydrateUserSession]
  );

  const resetPassword = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      throw new Error(translateAuthError(error));
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setRole(null);
    setPatientProfile(null);
    setAdminProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        authReady,
        role,
        patientProfile,
        adminProfile,
        loginWithEmail,
        registerPatientWithEmail,
        loginWithGoogle,
        resetPassword,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
