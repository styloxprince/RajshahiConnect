import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
} from '../lib/firebase';

export type AppRole = 'admin' | 'moderator' | 'user';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  role: AppRole;
  isAdmin: boolean;
  isModerator: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<AppRole>('user');
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser || !nextUser.emailVerified) {
        setRole('user');
        setAuthReady(true);
        return;
      }

      if (nextUser.email === BOOTSTRAPPED_ADMIN_EMAIL) {
        setRole('admin');
        setAuthReady(true);
        return;
      }

      try {
        const snap = await getDoc(doc(db, 'user_roles', nextUser.uid));
        if (snap.exists()) {
          const data = snap.data();
          if (data.active === true && (data.role === 'admin' || data.role === 'moderator')) {
            setRole(data.role);
          } else {
            setRole('user');
          }
        } else {
          setRole('user');
        }
      } catch {
        setRole('user');
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Google Sign-In failed:', error);
      setAuthError('লগইন সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।');
    }
  };

  const signOut = async () => {
    setAuthError(null);
    await firebaseSignOut(auth);
    setRole('user');
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authReady,
      role,
      isAdmin: role === 'admin',
      isModerator: role === 'admin' || role === 'moderator',
      authError,
      signInWithGoogle,
      signOut,
    }),
    [user, authReady, role, authError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
