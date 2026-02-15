import { Request, Response } from "express";
import { MessageRepository } from "../database/repository/message.repository";
import { createMessageSchema } from "../validation/message.validation";

export class MessageController {
    constructor(private readonly messageRepository: MessageRepository) {}

    // GET /conversations/:conversationId/messages
    // Lädt die Historie
    async getMessages(req: Request, res: Response): Promise<void> {
        const userId = req.user?.id; // Annahme: Auth Middleware setzt req.user
        const conversationId = Number(req.params.conversationId);

        if (!userId) {
            res.status(401).json({ error: "Nicht authentifiziert" });
            return;
        }

        if (isNaN(conversationId)) {
            res.status(400).json({ error: "Ungültige ID" });
            return;
        }

        const isParticipant = await this.messageRepository.isUserParticipant(userId, conversationId);
        if (!isParticipant) {
            res.status(403).json({ error: "Du bist kein Mitglied dieses Chats" });
            return;
        }

        const msgs = await this.messageRepository.getMessagesByConversationId(conversationId);
        
        // Array umdrehen, damit die ältesten Nachrichten zuerst kommen
        res.json(msgs.reverse());
    }

    // POST /messages
    // Sendet eine Nachricht (dient als REST Backup für Sockets oder initialer Call)
    async createMessage(req: Request, res: Response): Promise<void> {
        const userId = req.user?.id;
        
        if (!userId) {
            res.status(401).json({ error: "Nicht authentifiziert" });
            return;
        }

        try {
            const input = createMessageSchema.parse(req.body);

            const isParticipant = await this.messageRepository.isUserParticipant(userId, input.conversationId);
            if (!isParticipant) {
                res.status(403).json({ error: "Du bist kein Mitglied dieses Chats" });
                return;
            }

            const newMessage = await this.messageRepository.createMessage(userId, input);

            // HIER KÖNNTE MAN JETZT SOCKET TRIGGERN
            // z.B. io.to(`conversation_${input.conversationId}`).emit("new_message", newMessage);

            res.status(201).json(newMessage);
        } catch (_error: unknown) {
            res.status(400).json({ error: "Ungültige Daten" });
        }
    }

    // GET /messages/unread-count
    async getUnreadCount(req: Request, res: Response): Promise<void> {
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ error: "Nicht authentifiziert" });
            return;
        }

        const count = await this.messageRepository.getUnreadCountForUser(userId);
        res.json({ unreadCount: count });
    }

    // PATCH /conversations/:conversationId/read
    async markConversationRead(req: Request, res: Response): Promise<void> {
        const userId = req.user?.id;
        const conversationId = Number(req.params.conversationId);

        if (!userId) {
            res.status(401).json({ error: "Nicht authentifiziert" });
            return;
        }

        if (Number.isNaN(conversationId)) {
            res.status(400).json({ error: "Ungültige ID" });
            return;
        }

        const isParticipant = await this.messageRepository.isUserParticipant(userId, conversationId);
        if (!isParticipant) {
            res.status(403).json({ error: "Du bist kein Mitglied dieses Chats" });
            return;
        }

        await this.messageRepository.markConversationAsRead(userId, conversationId);
        res.status(204).send();
    }
}