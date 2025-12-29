// src/api/taskAssignments.api.ts
import { apiFetch } from "./http";

/**
 * User, der einer Task zugewiesen ist (inkl. Metadaten)
 * entspricht exakt dem Backend-Response
 */
export type TaskAssignmentUser = {
    taskId: number;
    userId: number;
    assignedAt: string;
    user: {
        id: number;
        firstName: string;
        lastName: string;
        imageUrl?: string;
        email: string;
        phoneNumber?: string;
        createdAt: string;
        updatedAt: string;
    };
};

/**
 * GET /tasks/:taskId/users
 * Liefert alle User, die einer Task zugewiesen sind
 */
export function getUsersForTask(taskId: number) {
    return apiFetch<TaskAssignmentUser[]>(`/tasks/${taskId}/users`);
}
