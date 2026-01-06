// client/src/api/projectMembers.api.ts
import { apiFetch } from "./http";

// Typ-Definition für ein Projektmitglied (basierend auf dem Join im Backend)
export type ProjectMember = {
    id: number;
    firstName: string | null;
    lastName: string | null;
    phoneNumber: string | null;
    email: string;
    imageUrl: string | null;
};

export type CheckMembershipResponse = {
    isMember: boolean;
    member?: unknown; 
};

/**
 * Alle Mitglieder eines Projekts abrufen
 * GET /projects/:projectId/members
 */
export function getProjectMembers(projectId: number) {
    return apiFetch<ProjectMember[]>(`/projects/${projectId}/members`);
}

/**
 * Prüfen, ob ein bestimmter User Mitglied ist
 * GET /projects/:projectId/members/:userId
 */
export function checkProjectMembership(projectId: number, userId: number) {
    return apiFetch<CheckMembershipResponse>(`/projects/${projectId}/members/${userId}`);
}

/**
 * Ein Mitglied zum Projekt hinzufügen
 * POST /projects/:projectId/members
 * Body: { userId: number }
 */
export function addProjectMember(projectId: number, userId: number) {
    return apiFetch<void>(`/projects/${projectId}/members`, {
        method: "POST",
        body: JSON.stringify({ userId }),
    });
}

/**
 * Ein Mitglied aus dem Projekt entfernen
 * DELETE /projects/:projectId/members/:userId
 */
export function removeProjectMember(projectId: number, userId: number) {
    return apiFetch<void>(`/projects/${projectId}/members/${userId}`, {
        method: "DELETE",
    });
}