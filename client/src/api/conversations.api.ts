import { apiFetch } from "./http";

export type Conversation = {
    id: number;
    type: "DIRECT" | "PROJECT" | "GROUP";
    displayName: string;
    displayImage?: string;
    lastMessage?: {
        content: string;
        createdAt: string;
    };
    updatedAt: string;
};

export type CreateDirectChatInput = {
    targetUserId: number;
};

export type UpdateConversationInput = {
    name: string;
};

/**
 * GET /conversations
 */
export function getMyConversations() {
    return apiFetch<Conversation[]>("/conversations");
}

/**
 * POST /conversations/direct
 */
export function startDirectChat(data: CreateDirectChatInput) {
    return apiFetch<{ id: number; isNew: boolean }>("/conversations/direct", {
        method: "POST",
        body: JSON.stringify(data),
    });
}

/**
 * PATCH /conversations/:id
 */
export function updateConversation(id: number, data: UpdateConversationInput) {
    return apiFetch<Conversation>(`/conversations/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });
}

/**
 * DELETE /conversations/:id
 */
export function deleteConversation(id: number) {
    return apiFetch<void>(`/conversations/${id}`, {
        method: "DELETE",
    });
}