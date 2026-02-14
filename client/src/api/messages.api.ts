import { apiFetch } from "./http";

export type Message = {
    id: number;
    content: string;
    userId: number;
    conversationId: number;
    createdAt: string;
    author?: {
        id: number;
        firstName: string;
        lastName: string;
        imageUrl?: string;
    };
};

export type CreateMessageInput = {
    conversationId: number;
    content: string;
};

/**
 * GET /conversations/:id/messages
 */
export function getMessages(conversationId: number) {
    return apiFetch<Message[]>(`/conversations/${conversationId}/messages`);
}

/**
 * POST /messages
 */
export function createMessage(data: CreateMessageInput) {
    return apiFetch<Message>("/messages", {
        method: "POST",
        body: JSON.stringify(data),
    });
}
export function getUnreadMessagesCount() {
    return apiFetch<{ unreadCount: number }>("/messages/unread-count");
}

export function markConversationRead(conversationId: number) {
    return apiFetch<void>(`/conversations/${conversationId}/read`, {
        method: "PATCH",
    });
}