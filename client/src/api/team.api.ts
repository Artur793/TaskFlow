import { apiFetch } from "./http";

export type User = {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
    imageUrl?: string;
}

export type Project = {
    id: number;
    title: string;
    description: string;
    createdByUserId: number;
    creatorFirstName: string;
    creatorLastName: string;
    creatorEmail: string;
    creatorPhoneNumber?: string;
    startDate: string;
    dueDate: string;
    members: User[];
}

/** GET /projects/users
 * Projekte mit zugehörigen Benutzern laden
 */
export function getProjectsWithUsers(searchTerm: string) {
    return apiFetch<Project[]>(`/projects/users${searchTerm ? `?search=${searchTerm}` : ""}`);
}
