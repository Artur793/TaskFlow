import React, { useEffect } from "react";
import { AxiosError } from "axios";
import { authService, type LoginRequest, type RegisterRequest } from "../services/authService";
import { decodeJWT, isTokenExpired, type DecodedToken } from "../utils/jwt";
import { useNavigate } from "react-router-dom";

// ============================================
// TYPES
// ============================================

export type User = {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  imageUrl?: string | null;
  phoneNumber?: string | null;
};

type AuthContextType = {
  user: User | null;
  accessToken: string | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  message: string | null;
  actions: {
    logout: () => void;
    login: (loginData: LoginRequest) => Promise<void>;
    register: (registerData: RegisterRequest) => Promise<void>;
    clearMessage: () => void;
  };
};

// ============================================
// HELPERS
// ============================================

function extractErrorMessage(error: unknown): string {
  if ((error as any)?.isAxiosError || error instanceof AxiosError) {
    const data = (error as any).response?.data as { error?: string; errors?: string[] };
    if (data?.error) return data.error;
    if (data?.errors) {
      if (Array.isArray(data.errors)) {
        return data.errors.join("\n");
      }
    }
    return (error as any).message;
  }
  if (error instanceof Error) return error.message;
  return "An unknown error occurred";
}

// ============================================
// CONTEXT & PROVIDER
// ============================================

const authContext = React.createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [accessToken, setAccessToken] = React.useState<string | null>(
      () => window.localStorage.getItem("accessToken")
  );
  const [user, setUser] = React.useState<User | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);

  const navigate = useNavigate();

  // Persist token in localStorage
  useEffect(() => {
    if (accessToken) {
      window.localStorage.setItem("accessToken", accessToken);
    } else {
      window.localStorage.removeItem("accessToken");
    }
  }, [accessToken]);

  // On mount and when token changes: check expiration and fetch profile
  useEffect(() => {
    const init = async () => {
      if (!accessToken) {
        setUser(null);
        return;
      }

      if (isTokenExpired(accessToken)) {
        console.warn("Token expired, logging out");
        setAccessToken(null);
        setUser(null);
        return;
      }

      const decoded = decodeJWT(accessToken);
      if (!decoded) {
        setAccessToken(null);
        setUser(null);
        return;
      }

      const userId = decoded.id;
      try {
        const profile = await authService.getCurrentUser(userId, accessToken);
        setUser(profile);
      } catch (error) {
        console.error("Error fetching user profile:", error);
        setAccessToken(null);
        setUser(null);
      }
    };

    void init();
  }, [accessToken]);

  const onLogin = async (loginData: LoginRequest) => {
    setIsLoading(true);
    setMessage(null);
    try {
      const { accessToken } = await authService.login(loginData);

      if (!accessToken) {
        throw new Error("No token received from server");
      }

      setAccessToken(accessToken);

      const decoded = decodeJWT(accessToken);
      const decodedRaw = JSON.parse(atob(accessToken.split(".")[1]));
      console.log("RAW TOKEN PAYLOAD:", decodedRaw);

      if (!decoded) {
        throw new Error("Failed to decode token");
      }

      console.log("Decoded token in AuthProvider:", decoded);
      const userId = decoded.id;
      const profile = await authService.getCurrentUser(userId, accessToken);
      setUser(profile);

      navigate("/"); // or whatever your main route is
    } catch (error) {
      const msg = extractErrorMessage(error);
      setMessage(msg);
      throw new Error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const onLogout = () => {
    setAccessToken(null);
    setUser(null);
    navigate("/login");
  };

  const onRegister = async (registerData: RegisterRequest) => {
    setIsLoading(true);
    setMessage(null);
    try {
      await authService.register(registerData);

      // Show success message and redirect to login
      setMessage("Registration successful! Please login with your new account.");
      navigate("/login");
    } catch (error) {
      const msg = extractErrorMessage(error);
      setMessage(msg);
      throw new Error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const value: AuthContextType = {
    user,
    accessToken,
    isLoggedIn: !!user && !isTokenExpired(accessToken),
    isLoading,
    message,
    actions: {
      logout: onLogout,
      login: onLogin,
      register: onRegister,
      clearMessage: () => setMessage(null),
    },
  };

  return <authContext.Provider value={value}>{children}</authContext.Provider>;
};

export const useAuth = () => {
  const context = React.useContext(authContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
