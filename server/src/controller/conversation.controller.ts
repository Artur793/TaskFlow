import { Request, Response } from "express";
import { ConversationRepository } from "../database/repository/conversation.repository";
import { createDirectChatSchema, createGroupChatSchema, updateConversationSchema } from "../validation/conversation.validation";

export class ConversationController {
    constructor(private readonly conversationRepository: ConversationRepository) {}

    // GET /conversations
    async getMyConversations(req: Request, res: Response): Promise<void> {
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ error: "Nicht authentifiziert" });
            return;
        }

        const rawConversations = await this.conversationRepository.getUserConversations(userId);

        // Transformation für das Frontend:
        // Wir berechnen den "Display-Namen" und das "Display-Bild" für jeden Chat.
        const formattedConversations = rawConversations.map((conv) => {
            let displayName = conv.name;
            let displayImage = null;

            // Logik: Wenn es eine DM ist, zeige den Namen des PARTNERS an, nicht meinen eigenen.
            if (conv.type === "DIRECT") {
                const partner = conv.participants.find((p) => p.user.id !== userId)?.user;
                if (partner) {
                    displayName = `${partner.firstName} ${partner.lastName}`;
                    displayImage = partner.imageUrl;
                }
            }
            
            // Wenn keine Nachricht da ist, ist der Chat leer
            const lastMessage = conv.messages[0] || null;

            return {
                id: conv.id,
                type: conv.type,
                displayName,
                displayImage,
                lastMessage: lastMessage ? {
                    content: lastMessage.content,
                    createdAt: lastMessage.createdAt
                } : null,
                updatedAt: conv.updatedAt
            };
        });

        res.json(formattedConversations);
    }

    // POST /conversations/direct
    async createDirectChat(req: Request, res: Response): Promise<void> {
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ error: "Nicht authentifiziert" });
            return;
        }

        try {
            const { targetUserId } = createDirectChatSchema.parse(req.body);

            if (targetUserId === userId) {
                 res.status(400).json({ error: "Du kannst nicht mit dir selbst chatten (noch nicht)" });
                 return;
            }

            // 1. Checken, ob Chat schon existiert
            const existing = await this.conversationRepository.findExistingDirectConversation(userId, targetUserId);
            
            if (existing) {
                // Wenn er schon existiert, geben wir einfach dessen ID zurück
                res.status(200).json({ id: existing.id, isNew: false });
                return;
            }

            // 2. Wenn nicht, neuen erstellen
            const newConv = await this.conversationRepository.createDirectConversation(userId, targetUserId);
            res.status(201).json({ id: newConv.id, isNew: true });

        } catch (error) {
            res.status(400).json({ error: "Ungültige Anfrage" });
        }
    }

    // NEU: POST /conversations/group
    async createGroupChat(req: Request, res: Response): Promise<void> {
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ error: "Nicht authentifiziert" });
            return;
        }

        try {
            const { name, participantIds } = createGroupChatSchema.parse(req.body);

            // Gruppe erstellen
            const newConv = await this.conversationRepository.createGroupConversation(userId, name, participantIds);
            
            res.status(201).json({ id: newConv.id });

        } catch (error) {
            console.error(error);
            res.status(400).json({ error: "Ungültige Anfrage" });
        }
    }

    // PATCH /conversations/:id
    async updateConversation(req: Request, res: Response): Promise<void> {
        const userId = req.user?.id;
        const conversationId = Number(req.params.id);

        //if (!userId) { /* ... 401 ... */ return; }

        try {
            const { name } = updateConversationSchema.parse(req.body);

            // Check: Existiert der Chat und darf der User editieren?
            const conv = await this.conversationRepository.getConversationById(conversationId);
            if (!conv) {
                res.status(404).json({ error: "Chat nicht gefunden" });
                return;
            }

            // Logik: Nur Gruppenchats oder Projektchats sollten Namen haben.
            // Und nur Teilnehmer dürfen ändern.
            const isParticipant = conv.participants.some(p => p.userId === userId);
            if (!isParticipant) {
                res.status(403).json({ error: "Kein Zugriff" });
                return;
            }

            if (conv.type === "DIRECT") {
                res.status(400).json({ error: "Direktnachrichten können nicht umbenannt werden" });
                return;
            }

            if (name) {
                const updated = await this.conversationRepository.updateConversation(conversationId, name);
                res.json(updated);
            } else {
                res.json(conv);
            }

        } catch (error) {
            res.status(400).json({ error: "Ungültige Eingabe" });
        }
    }

    // DELETE /conversations/:id
    async deleteConversation(req: Request, res: Response): Promise<void> {
        const userId = req.user?.id;
        const conversationId = Number(req.params.id);

        //if (!userId) { /* ... 401 ... */ return; }

        // Check Berechtigung
        const conv = await this.conversationRepository.getConversationById(conversationId);
        if (!conv) {
            res.status(404).json({ error: "Chat nicht gefunden" });
            return;
        }

        const isParticipant = conv.participants.some(p => p.userId === userId);
        if (!isParticipant) {
            res.status(403).json({ error: "Kein Zugriff" });
            return;
        }
        
        await this.conversationRepository.deleteConversation(conversationId);
        res.status(204).send();
    }
}