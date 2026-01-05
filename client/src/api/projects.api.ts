// src/api/projects.api.ts
import { apiFetch } from "./http";
import type { Task } from "./tasks.api";
import type { User } from "../providers/AuthProvider.tsx"
export type Project = {
    id: number;
    title: string;
    description?: string | null;
    startDate: string;
    dueDate: string;
    createdByUserId: number;
    createdAt: string;
    updatedAt: string;
    tasks?: Task[];
};

export type CreateProjectInput = {
    title: string;
    startDate: string;
    dueDate: string;
    description?: string;
    createdByUserId: number; // ✅ JETZT ERLAUBT
};
/**
 * GET /projects/my-projects
 * → Projekte, bei denen der eingeloggte User
 *   entweder Owner oder Member ist
 */
export function getMyProjects() {
    return apiFetch<Project[]>("/projects/my-projects");
}

export function getProjectById(id: number) {
    return apiFetch<Project>(`/projects/${id}`);
}


export function getUsersForProject(projectId: number) {
    return apiFetch<User[]>(`/projects/${projectId}/users`);
}


export function createProject(data: CreateProjectInput) {
    return apiFetch<Project>("/projects", {
        method: "POST",
        body: JSON.stringify(data),
    });
}

export function updateProject(
    id: number,
    data: Partial<Omit<CreateProjectInput, "createdByUserId">>
) {
    return apiFetch<Project>(`/projects/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });
}

export function deleteProject(id: number) {
    return apiFetch<void>(`/projects/${id}`, {
        method: "DELETE",
    });
}
