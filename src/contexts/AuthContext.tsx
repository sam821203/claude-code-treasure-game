import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  User,
  fetchCurrentUser,
  login as apiLogin,
  logout as apiLogout,
  signup as apiSignup,
} from '@/lib/api';

interface AuthContextValue {
  user: User | null;
  isGuest: boolean;
  loading: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signUp: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  continueAsGuest: () => void;
  exitGuestMode: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCurrentUser()
      .then(setUser)
      .finally(() => setLoading(false));
  }, []);

  const signIn = async (username: string, password: string) => {
    const loggedInUser = await apiLogin(username, password);
    setUser(loggedInUser);
    setIsGuest(false);
  };

  const signUp = async (username: string, password: string) => {
    const newUser = await apiSignup(username, password);
    setUser(newUser);
    setIsGuest(false);
  };

  const signOut = async () => {
    await apiLogout();
    setUser(null);
  };

  const continueAsGuest = () => setIsGuest(true);
  const exitGuestMode = () => setIsGuest(false);
  const updateUser = (updatedUser: User) => setUser(updatedUser);

  return (
    <AuthContext.Provider
      value={{ user, isGuest, loading, signIn, signUp, signOut, continueAsGuest, exitGuestMode, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
