// src/api/taskAssignments.api.ts
import { apiFetch } from "./http";

/**
 * User, der einer Task zugewiesen ist
 * entspricht exakt dem Backend-Response:
 * taskAssignments + user relation
 */
export type TaskAssignmentUser = {
    taskId: number;
    userId: number;
    assignedAt: string;
    user: {
        id: number;
        firstName: string;
        lastName: string;
        email: string;
        imageUrl?: string;
        phoneNumber?: string;
        createdAt: string;
        updatedAt: string;
    };
};

export type Task = {
    id: number;
    title: string;
    description?: string;
    status: "todo" | "in_progress" | "done" | "unsuccessful"; 
    priority: "low" | "medium" | "high";
    startDate: string; // YYYY-MM-DD
    dueDate: string;   // YYYY-MM-DD
    projectId: number;
};

/**
 * Assignment-Objekt (ohne Relation)
 * Rückgabe von POST /assign
 */
export type TaskAssignment = {
    taskId: number;
    userId: number;
    assignedAt: string;
};

/**
 * GET /tasks/:taskId/users
 * → Alle User, die einer Task zugewiesen sind
 */
export function getUsersForTask(taskId: number) {
    return apiFetch<TaskAssignmentUser[]>(
        `/tasks/${taskId}/users`
    );
}

/**
 * POST /tasks/:taskId/assign
 * Body: { userId }
 * → weist einen User einer Task zu
 */
export function assignUserToTask(taskId: number, userId: number) {
    return apiFetch<{ assignment: TaskAssignment }>(
        `/tasks/${taskId}/assign`,
        {
            method: "POST",
            body: JSON.stringify({ userId }),
        }
    );
}

/**
 * DELETE /tasks/:taskId/unassign/:userId
 * → entfernt einen User von einer Task
 */
export function unassignUserFromTask(taskId: number, userId: number) {
    return apiFetch<void>(
        `/tasks/${taskId}/unassign/${userId}`,
        {
            method: "DELETE",
        }
    );
}

/**
 * GET /users/:userId/tasks
 * → Alle Tasks, die einem User zugewiesen sind
 *
 * (Wird in Tasks.tsx genutzt)
 */
export function getTasksForUser(userId: number) {
    return apiFetch<Task[]>(
        `/users/${userId}/tasks`
    );
}
