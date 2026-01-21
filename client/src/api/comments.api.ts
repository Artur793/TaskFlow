// src/api/comments.api.ts
import { apiFetch } from "./http";

/**
 * Entspricht comments-Table
 */
export type Comment = {
    id: number;
    taskId: number;
    authorUserId: number;
    parentCommentId?: number | null;
    content: string;
    createdAt: string;

    author?: {
        id: number;
        firstName: string;
        lastName: string;
        imageUrl: string;
    };
    replies?: Comment[];
};

/**
 * GET /tasks/:taskId/comments
 */
export function getCommentsByTask(taskId: number) {
    return apiFetch<Comment[]>(`/tasks/${taskId}/comments`);
}

/**
 * POST /tasks/:taskId/comments
 * createCommentSchema
 *
 * authorUserId kommt i.d.R. aus dem JWT im Backend
 * → Frontend muss ihn NICHT mitschicken, wenn ihr Auth nutzt
 */
export function createComment(
    taskId: number,
    data: {
        content: string;
        authorUserId: number;
        parentCommentId?: number | null;
    },
) {
    return apiFetch<Comment>(`/tasks/${taskId}/comments`, {
        method: "POST",
        body: JSON.stringify(data),
    });
}

export function replyToComment(
    commentId: number,
    data: {
        content: string;
        authorUserId: number;
        parentCommentId?: number | null;
    },
) {
    return apiFetch<Comment>(`/comments/${commentId}/replies`, {
        method: "POST",
        body: JSON.stringify(data),
    });
}

/**
 * PATCH /comments/:id
 */
export function updateComment(id: number, content: string) {
    return apiFetch<Comment>(`/comments/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ content }),
    });
}

/**
 * DELETE /comments/:id
 */
export function deleteComment(id: number) {
    return apiFetch<void>(`/comments/${id}`, {
        method: "DELETE",
    });
}

export function updatecomment(id: number, content: string) {
    return apiFetch<Comment>(`/comments/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ content }),
    });
}
