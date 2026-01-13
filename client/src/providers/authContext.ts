import React from "react";
import type { User, AuthMessage } from "./AuthProvider";
import type { LoginRequest, RegisterRequest } from "../services/authService";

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

export const authContext = React.createContext<AuthContextType | null>(null);
