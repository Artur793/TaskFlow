// src/providers/AuthProvider.tsx

import React, { createContext, useContext } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useNavigate } from 'react-router-dom';

// Typ-Definitionen (Passwort wird für die "Datenbank" benötigt)
export type LoginData = {
  email: string;
  password: string;
};

export type RegisterData = {
  vorname: string;
  nachname: string;
  email: string;
  password: string;
};

// User-Typ für den eingeloggten Zustand (ohne Passwort)
export type User = {
  id: string;
  email: string;
  vorname: string;
};

// User-Typ für die "Datenbank" (mit Passwort)
type StoredUser = User & { password: string };

type AuthContextType = {
  user: User | null;
  isLoggedIn: boolean;
  actions: {
    logout: () => void;
    login: (loginData: LoginData) => Promise<void>;
    register: (registerData: RegisterData) => Promise<void>;
  };
};

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();
  const [user, setUser] = useLocalStorage<User | null>('user', {id: '1', email: "alo@GiMailShirt.com", vorname: "Dan"});
  
  // Unsere "Benutzerdatenbank" im localStorage
  const [userDatabase, setUserDatabase] = useLocalStorage<StoredUser[]>('users_db', []);

  const login = async (loginData: LoginData) => {
    console.log('Versuche Login für:', loginData.email);

    // Finde den Benutzer in der "Datenbank"
    const foundUser = userDatabase.find(
      (dbUser: User) => dbUser.email === loginData.email
    );

    // Prüfe, ob der Benutzer existiert und das Passwort stimmt
    if (foundUser && foundUser.password === loginData.password) {
      // Passwort aus dem User-Objekt entfernen, bevor es im State gespeichert wird
      const { password, ...userToLogin } = foundUser;
      setUser(userToLogin);
      navigate('/', { replace: true });
    } else {
      // Wenn das Backend fertig ist, kommt die Fehlermeldung von dort
      throw new Error('E-Mail oder Passwort ist falsch.');
    }
  };

  const register = async (registerData: RegisterData) => {
    console.log('Versuche Registrierung für:', registerData.email);

    // Prüfe, ob der Benutzer bereits existiert
    if (userDatabase.some((dbUser: User) => dbUser.email === registerData.email)) {
      throw new Error('Ein Benutzer mit dieser E-Mail existiert bereits.');
    }

    // Erstelle einen neuen Benutzer für die "Datenbank"
    const newUser: StoredUser = {
      id: new Date().getTime().toString(), // Einfache, einzigartige ID
      ...registerData,
    };

    // Füge den neuen Benutzer zur "Datenbank" hinzu
    setUserDatabase([...userDatabase, newUser]);

    // Logge den neuen Benutzer direkt ein
    const { password, ...userToLogin } = newUser;
    setUser(userToLogin);
    navigate('/', { replace: true });
  };

  const logout = () => {
    setUser(null);
    navigate('/auth/login', { replace: true });
  };

  const value: AuthContextType = {
    user,
    isLoggedIn: !!user,
    actions: {
      login,
      register,
      logout,
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth muss innerhalb eines AuthProvider verwendet werden');
  }
  return context;
};