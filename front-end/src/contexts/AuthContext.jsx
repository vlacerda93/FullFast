import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from 'firebase/auth';
import { auth, githubProvider } from '../services/firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    localStorage.removeItem('terabits_token');
    localStorage.removeItem('terabits_user');

    return onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser ? {
        id: firebaseUser.uid,
        name: firebaseUser.displayName || firebaseUser.email || 'GitHub User',
        email: firebaseUser.email,
        avatar: firebaseUser.photoURL
      } : null);

      setLoading(false);
    });
  }, []);

  const loginWithGithub = async () => {
    const result = await signInWithPopup(auth, githubProvider);

    setUser({
      id: result.user.uid,
      name: result.user.displayName || result.user.email || 'GitHub User',
      email: result.user.email,
      avatar: result.user.photoURL
    });

    return result;
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      isAuthenticated: !!user,
      loginWithGithub,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
