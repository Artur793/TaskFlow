import React, { useEffect } from "react";
import { AxiosError } from "axios";
import { authService, type LoginRequest, type RegisterRequest } from "../services/authService";
import { authContext } from "./authContext";
import { decodeJWT, isTokenExpired } from "../utils/jwt";
import { useNavigate } from "react-router-dom";

// ============================================
// TYPES
// ============================================

export type AuthMessageType = "success" | "error";

export type AuthMessage = {
    type: AuthMessageType;
    text: string;
};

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
    isAuthReady: boolean;
    message: AuthMessage | null;
    actions: {
        logout: () => void;
        login: (loginData: LoginRequest) => Promise<void>;
        register: (registerData: RegisterRequest) => Promise<void>;
        clearMessage: () => void;
        updateUserInContext: (user: User) => void;
    };
};

// ============================================
// HELPERS
// ============================================

type AxiosErrorResponseData = { error?: string; errors?: string[] };

function extractErrorMessage(error: unknown): string {
    if ((error as AxiosError)?.isAxiosError || error instanceof AxiosError) {
        const axiosError = error as AxiosError<AxiosErrorResponseData>;
        const data = axiosError.response?.data;
        if (data?.error) return data.error;
        if (data?.errors && Array.isArray(data.errors)) {
            return data.errors.join("\n");
        }
        return axiosError.message;
    }
    if (error instanceof Error) return error.message;
    return "An unknown error occurred";
}

// ============================================
// CONTEXT & PROVIDER
// ============================================

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [accessToken, setAccessToken] = React.useState<string | null>(() =>
        window.localStorage.getItem("accessToken"),
    );
    const [user, setUser] = React.useState<User | null>(null);
    const [isLoading, setIsLoading] = React.useState(false);
    const [isAuthReady, setIsAuthReady] = React.useState(false);
    const [message, setMessage] = React.useState<AuthMessage | null>(null);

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
                setIsAuthReady(true);
                return;
            }

            if (isTokenExpired(accessToken)) {
                console.warn("Token expired, logging out");
                setAccessToken(null);
                setUser(null);
                setIsAuthReady(true);
                return;
            }

            const decoded = decodeJWT(accessToken);
            if (!decoded) {
                setAccessToken(null);
                setUser(null);
                setIsAuthReady(true);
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
            } finally {
                setIsAuthReady(true);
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
                setMessage({ type: "error", text: "Kein Token erhalten vom Server" });
                return;
            }

            setAccessToken(accessToken);

            const decoded = decodeJWT(accessToken);
            if (!decoded) {
                setMessage({
                    type: "error",
                    text: "Fehler beim Dekodieren des Tokens",
                });
                return;
            }

            const userId = decoded.id;
            const profile = await authService.getCurrentUser(userId, accessToken);
            setUser(profile);

            navigate("/");
        } catch (error) {
            const msg = extractErrorMessage(error);
            setMessage({ type: "error", text: msg });
            return;
        } finally {
            setIsLoading(false);
        }
    };

    const onLogout = () => {
        setAccessToken(null);
        setUser(null);
        navigate("/auth/login");
    };

    const onRegister = async (registerData: RegisterRequest) => {
        setIsLoading(true);
        setMessage(null);
        try {
            await authService.register(registerData);

            setMessage({
                type: "success",
                text: "Registrierung erfolgreich! Bitte melden Sie sich mit Ihrem neuen Konto an.",
            });
            navigate("/auth/login");
        } catch (error) {
            const msg = extractErrorMessage(error);
            setMessage({ type: "error", text: msg });
            return;
        } finally {
            setIsLoading(false);
        }
    };

    const updateUserInContext = (updatedUser: User) => {
        setUser(updatedUser);
    };

    const value: AuthContextType = {
        user,
        accessToken,
        isLoggedIn: !!user && !isTokenExpired(accessToken),
        isLoading,
        isAuthReady,
        message,
        actions: {
            logout: onLogout,
            login: onLogin,
            register: onRegister,
            clearMessage: () => setMessage(null),
            updateUserInContext,
        },
    };

    return <authContext.Provider value={value}>{children}</authContext.Provider>;
};
