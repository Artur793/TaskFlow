import { eq, desc, and } from "drizzle-orm";
import { messages } from "../schema/messages.schema";
import { conversationParticipants } from "../schema/conversationParticipants.schema";
import { Database } from "../db";
import { CreateMessageInput } from "../../validation/message.validation";

export class MessageRepository {
    constructor(private readonly db: Database) {}

    // Erstellt eine neue Nachricht
    async createMessage(userId: number, data: CreateMessageInput) {
        const [newMessage] = await this.db
            .insert(messages)
            .values({
                content: data.content,
                conversationId: data.conversationId,
                userId: userId,
            })
            .returning();
        
        return newMessage;
    }

    // Lädt Nachrichten einer Konversation (die letzten 50)
    async getMessagesByConversationId(conversationId: number, limit = 50) {
        return this.db.query.messages.findMany({
            where: eq(messages.conversationId, conversationId),
            orderBy: [desc(messages.createdAt)],
            limit: limit,
            with: {
                author: {
                    columns: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        imageUrl: true,
                    },
                },
            },
        });
    }

    // Sicherheits-Check: Ist der User überhaupt Teilnehmer dieser Konversation?
    async isUserParticipant(userId: number, conversationId: number): Promise<boolean> {
        const participant = await this.db.query.conversationParticipants.findFirst({
            where: and(
                eq(conversationParticipants.userId, userId),
                eq(conversationParticipants.conversationId, conversationId)
            ),
        });
        return !!participant;
    }
}