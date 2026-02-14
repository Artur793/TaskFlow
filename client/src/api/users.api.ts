// client/src/api/users.api.ts
import { apiFetch } from "./http";

export type User = {
    id: number;
    email: string;
    firstName: string;
    lastName: string;
    imageUrl?: string | null;
};

/**
 * Suche nach Benutzern (für das Hinzufügen zum Team)
 * GET /users?search=...
 */
export function searchUsers(searchTerm: string) {
    const url = new URLSearchParams();
    if (searchTerm) {
        url.set("search", searchTerm);
    }
    const query = url.toString();
    return apiFetch<User[]>(`/users${query ? `?${query}` : ""}`);
}
