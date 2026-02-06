import { apiFetch } from "./http";

export type Participant = {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    imageUrl?: string | null;
    phoneNumber?: string | null;
};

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
    createdAt?: string; 
    participants?: Participant[];
};

export type CreateDirectChatInput = {
    targetUserId: number;
};

export type CreateGroupChatInput = {
    name: string;
    participantIds: number[];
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
export function createDirectChat(data: CreateDirectChatInput) {
    return apiFetch<{ id: number; isNew: boolean }>("/conversations/direct", {
        method: "POST",
        body: JSON.stringify(data),
    });
}

/**
 * POST /conversations/group
 */
export function createGroupChat(data: CreateGroupChatInput) {
    return apiFetch<{ id: number }>("/conversations/group", {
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