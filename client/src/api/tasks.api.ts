// src/api/tasks.api.ts
import { apiFetch } from "./http";

/**
 * Muss exakt dem tasks-Table entsprechen
 */
export type Task = {
    id: number;
    title: string;
    description?: string;
    status: "todo" | "in_progress" | "done" | "unsuccessful";
    priority: "low" | "medium" | "high";
    startDate: string; // YYYY-MM-DD
    dueDate: string; // YYYY-MM-DD
    projectId: number;
    position: number;
};

export type Filter = {
    status?: string;
    searchTerm?: string;
    priority?: string;
};

/**
 * GET /tasks?projectId=...
 */
export function getTasksByProject(projectId: number) {
    return apiFetch<Task[]>(`/tasks?projectId=${projectId}`);
}

/**
 * GET /users/:userId/tasks
 * Aufgaben für einen bestimmten User laden
 */
export function getTasksForUser(userId: number, filter: Filter) {
    const url = new URLSearchParams();
    if (filter.searchTerm) url.set("search", filter.searchTerm);
    if (
        filter.status &&
        ["todo", "in_progress", "done", "unsuccessful", "all"].includes(filter.status)
    )
        url.set("status", filter.status);
    if (filter.priority && ["low", "medium", "high", "all"].includes(filter.priority))
        url.set("priority", filter.priority);
    const query = url.toString();
    return apiFetch<Task[]>(`/users/${userId}/tasks${query ? `?${query}` : ""}`);
}
/**
 * GET /tasks/:id
 */
export function getTaskById(id: number) {
    return apiFetch<Task>(`/tasks/${id}`);
}

/**
 * POST /tasks
 * createTaskSchema
 */
export function createTask(data: {
    title: string;
    status: Task["status"];
    priority: Task["priority"];
    startDate: string;
    dueDate: string;
    projectId: number;
    description?: string;
}) {
    return apiFetch<Task>("/tasks", {
        method: "POST",
        body: JSON.stringify(data),
    });
}

/**
 * PATCH /tasks/:id
 * updateTaskSchema
 */
export function updateTask(
    id: number,
    data: Partial<{
        title: string;
        status: Task["status"];
        priority: Task["priority"];
        startDate: string;
        dueDate: string;
        description?: string;
        projectId: number;
    }>,
) {
    return apiFetch<Task>(`/tasks/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });
}

/**
 * PATCH /tasks/:id
 * Aktualisiert den Status einer Aufgabe (für Drag & Drop)
 */
export function updateTaskStatus(
    taskId: number,
    status: Task["status"],
) {
    return apiFetch<void>(`/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
    });
}

/**
 * PATCH /tasks/:id
 * Aktualisiert Status UND Position für Drag & Drop
 */
export function moveTask(
    taskId: number,
    status: Task["status"],
    position: number
) {
    return apiFetch<void>(`/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify({ status, position }),
    });
}

/**
 * DELETE /tasks/:id
 */
export function deleteTask(id: number) {
    return apiFetch<void>(`/tasks/${id}`, {
        method: "DELETE",
    });
}
