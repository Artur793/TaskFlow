import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000';

const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

export type LoginRequest = {
    email: string;
    password: string;
};

export type RegisterRequest = {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    imageUrl?: string;
    phoneNumber?: string;
};

export type LoginResponse = {
    accessToken: string;
};

export type RegisterResponse = {
    user: {
        id: number;
        firstName: string;
        lastName: string;
        email: string;
        imageUrl?: string | null;
        phoneNumber?: string | null;
        createdAt: string;
        updatedAt: string;
    };
};

export type UserProfile = {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    imageUrl?: string | null;
    phoneNumber?: string | null;
    createdAt: string;
    updatedAt: string;
};

export const authService = {
    /**
     * Login with email and password
     * Returns: { accessToken }
     */
    login: async (loginData: LoginRequest): Promise<LoginResponse> => {
        const response = await apiClient.post<LoginResponse>(
            '/auth/login',
            loginData
        );
        return response.data;
    },

    /**
     * Register a new user
     * Returns: { user: {...} }
     */
    register: async (registerData: RegisterRequest): Promise<RegisterResponse> => {
        const response = await apiClient.post<RegisterResponse>(
            '/auth/register',
            registerData
        );
        return response.data;
    },

    /**
     * Get current user profile
     * Requires: Authorization header with token
     */
    getCurrentUser: async (userId: number, token: string): Promise<UserProfile> => {
        const response = await apiClient.get<UserProfile>(`/users/${userId}`, {
            headers: {
                // HIER WAR DER FEHLER: "Bearer " fehlte
                Authorization: `Bearer ${token}`, 
            },
        });
        return response.data;
    },
};
