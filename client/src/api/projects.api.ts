// src/api/projects.api.ts
import { apiFetch } from "./http";
import type { Task } from "./tasks.api";
import type { User } from "../providers/AuthProvider.tsx";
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
    createdByUserId: number;
};

export type ProjectFilter = {
    search?: string;
    sortBy?: "title" | "startDate" | "dueDate";
    sortOrder?: "asc" | "desc";
};

/**
 * GET /projects/my-projects
 * → Projekte, bei denen der eingeloggte User
 *   entweder Owner oder Member ist
 */
export function getMyProjects(filter: ProjectFilter = {}) {
    const url = new URLSearchParams();

    if (filter.search) url.set("search", filter.search);
    if (filter.sortBy) url.set("sortBy", filter.sortBy);
    if (filter.sortOrder) url.set("sortOrder", filter.sortOrder);

    const query = url.toString();
    return apiFetch<Project[]>(`/projects/my-projects${query ? `?${query}` : ""}`);
}

/**
 * GET /projects/:id
 */
export function getProjectById(id: number) {
    return apiFetch<Project>(`/projects/${id}`);
}

/**
 * GET /projects/:id/users
 */
export function getUsersForProject(projectId: number) {
    return apiFetch<User[]>(`/projects/${projectId}/users`);
}

/**
 * GET /projects/:id/author
 */
export function getProjectAuthor(projectId: number) {
    return apiFetch<{
        firstName: string;
        lastName: string;
        email: string;
        phoneNumber: string;
        imageUrl: string;
    }>(`/projects/${projectId}/author`);
}

/**
 * POST /projects
 */
export function createProject(data: CreateProjectInput) {
    return apiFetch<Project>("/projects", {
        method: "POST",
        body: JSON.stringify(data),
    });
}

/**
 * PATCH /projects/:id
 */
export function updateProject(
    id: number,
    data: Partial<Omit<CreateProjectInput, "createdByUserId">>,
) {
    return apiFetch<Project>(`/projects/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });
}

/**
 * DELETE /projects/:id
 */
export function deleteProject(id: number) {
    return apiFetch<void>(`/projects/${id}`, {
        method: "DELETE",
    });
}
