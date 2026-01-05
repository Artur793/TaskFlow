// src/api/projects.api.ts
import { apiFetch } from "./http";
import type { Task } from "./tasks.api.ts";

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
    description?: string;
    startDate: string;
    dueDate: string;
    createdByUserId: number;
    createdAt: string;
    updatedAt: string;
    tasks: Task[];
    members: User[];
}

export function getProjects(searchTerm: string) {
    return apiFetch<Project[]>(`/projects${searchTerm?`?search=${searchTerm}`:""}`);
}

/**
 * GET /projects/:id
 */
export function getProjectById(id: number) {
    return apiFetch<Project>(`/projects/${id}`);
}

/**
 * POST /projects
 * muss createProjectSchema erfüllen
 */
export function createProject(data: {
    title: string;
    startDate: string; // YYYY-MM-DD
    dueDate: string;   // YYYY-MM-DD
    description?: string;
}) {
    return apiFetch<Project>("/projects", {
        method: "POST",
        body: JSON.stringify(data),
    });
}

/**
 * PATCH /projects/:id
 * updateProjectSchema (alles optional)
 */
// using  partial type , for the user to send just the field to modify
export function updateProject(
    id: number,
    data: Partial<{
        title: string;
        startDate: string;
        dueDate: string;
        description?: string;
    }>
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
