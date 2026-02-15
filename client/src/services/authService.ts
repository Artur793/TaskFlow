import axios from "axios";

const API_BASE_URL = "http://localhost:5000";

const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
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

export type UpdateUserRequest = {
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
    imageUrl?: string | null;
    imageFile?: File;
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
        const response = await apiClient.post<LoginResponse>("/auth/login", loginData);
        return response.data;
    },

    /**
     * Register a new user
     * Returns: { user: {...} }
     */
    register: async (registerData: RegisterRequest): Promise<RegisterResponse> => {
        const response = await apiClient.post<RegisterResponse>("/auth/register", registerData);
        return response.data;
    },

    /**
     * Get current user profile
     * Requires: Authorization header with token
     */
    getCurrentUser: async (userId: number, token: string): Promise<UserProfile> => {
        const response = await apiClient.get<UserProfile>(`/users/${userId}`, {
            headers: {
                Authorization: token,
            },
        });
        return response.data;
    },

    updateUser: async (
        userId: number,
        token: string,
        data: UpdateUserRequest,
    ): Promise<UserProfile> => {
        const formData = new FormData();

        if (data.firstName) formData.append("firstName", data.firstName);
        if (data.lastName) formData.append("lastName", data.lastName);
        if (data.phoneNumber) formData.append("phoneNumber", data.phoneNumber);

        if (data.imageFile) {
            formData.append("image", data.imageFile);
        } else if (data.imageUrl === "" || data.imageUrl === null) {
            formData.append("imageUrl", ""); 
        }

        const response = await apiClient.patch(`/users/${userId}`, formData, {
            headers: {
                Authorization: token,
                "Content-Type": "multipart/form-data",
            },
        });
        return response.data;
    },

    changePassword: async (userId: number, token: string, newPassword: string): Promise<void> => {
        await apiClient.patch(
            `/users/${userId}/password`,
            { newPassword },
            {
                headers: {
                    Authorization: token,
                },
            },
        );
    },
};
