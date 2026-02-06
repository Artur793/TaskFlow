import { eq, and, sql, desc, inArray } from "drizzle-orm";
import { conversations } from "../schema/conversations.schema";
import { conversationParticipants } from "../schema/conversationParticipants.schema";
import { Database } from "../db";

export class ConversationRepository {
    constructor(private readonly db: Database) {}

    // 1. Alle Chats eines Users laden (für die Übersicht)
    async getUserConversations(userId: number) {
        // Schritt 1: Finde alle Conversation-IDs, in denen der User ist
        const memberships = await this.db.query.conversationParticipants.findMany({
            where: eq(conversationParticipants.userId, userId),
            columns: { conversationId: true },
        });

        const conversationIds = memberships.map((m) => m.conversationId);

        if (conversationIds.length === 0) return [];

        // Schritt 2: Lade die eigentlichen Conversations mit Details
        return this.db.query.conversations.findMany({
            where: inArray(conversations.id, conversationIds),
           // Optional: Sortieren nach letztem Update (braucht updated_at im Schema)
           // orderBy: [desc(conversations.updatedAt)], 
            with: {
                participants: {
                    with: {
                        user: {
                            columns: {
                                id: true,
                                firstName: true,
                                lastName: true,
                                email: true,
                                imageUrl: true,
                            },
                        },
                    },
                },
                messages: {
                    limit: 1,
                    orderBy: (messages, { desc }) => [desc(messages.createdAt)],
                    columns: {
                        content: true,
                        createdAt: true,
                    },
                },
            },
        });
    }

    // 2. Prüfen, ob schon ein DM-Chat zwischen User A und User B existiert
    async findExistingDirectConversation(userA: number, userB: number) {        
        const userAConvos = await this.getUserConversations(userA);
        
        const existing = userAConvos.find((conv) => 
            conv.type === "DIRECT" && 
            conv.participants.some((p) => p.user.id === userB)
        );

        return existing || null;
    }

    // 3. Neue Conversation erstellen
    async createDirectConversation(initiatorId: number, targetUserId: number) {
        return await this.db.transaction(async (tx) => {
            // A) Conversation erstellen
            const [newConv] = await tx.insert(conversations).values({
                type: "DIRECT",
                name: null,
            }).returning();

            // B) Beide Teilnehmer hinzufügen
            await tx.insert(conversationParticipants).values([
                { conversationId: newConv.id, userId: initiatorId },
                { conversationId: newConv.id, userId: targetUserId },
            ]);

            return newConv;
        });
    }
    
    // 4. Conversation erstellen für ein Projekt
    async createProjectConversation(projectId: number, projectTitle: string, userIds: number[]) {
         return await this.db.transaction(async (tx) => {
             // Conversation erstellen
            const [newConv] = await tx.insert(conversations).values({
                type: "PROJECT",
                name: projectTitle,
                projectId: projectId
            }).returning();

            // Teilnehmer hinzufügen
            if(userIds.length > 0) {
                 const participants = userIds.map(uid => ({
                    conversationId: newConv.id,
                    userId: uid
                }));
                await tx.insert(conversationParticipants).values(participants);
            }
            
            return newConv;
         })
    }

    // 5. Neue Gruppen-Conversation erstellen
    async createGroupConversation(creatorId: number, name: string, participantIds: number[]) {
        return await this.db.transaction(async (tx) => {
            const [newConv] = await tx.insert(conversations).values({
                type: "GROUP",
                name: name,
            }).returning();
    
            // Sicherstellen, dass der Ersteller auch Teilnehmer ist
            const uniqueIds = Array.from(new Set([creatorId, ...participantIds]));
    
            const participantsData = uniqueIds.map(uid => ({
                conversationId: newConv.id,
                userId: uid
            }));
    
            await tx.insert(conversationParticipants).values(participantsData);
    
            return newConv;
        });
    }

    // 6. Conversation nach ID laden
    async getConversationById(id: number) {
        return this.db.query.conversations.findFirst({
            where: eq(conversations.id, id),
            with: {
                participants: true
            }
        });
    }

    // 7. Conversation updaten (z.B. für Gruppen-Chats)
    async updateConversation(id: number, name: string) {
        const [updated] = await this.db
            .update(conversations)
            .set({ name, updatedAt: new Date() })
            .where(eq(conversations.id, id))
            .returning();
        return updated;
    }

    // 8. Conversation löschen
    async deleteConversation(id: number) {
        await this.db.delete(conversations).where(eq(conversations.id, id));
        return true;
    }
}