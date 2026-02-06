import { z } from "zod";
import { createSelectSchema } from "drizzle-zod";
import { messages } from "../database/schema/messages.schema";

// Schema für den Datenbank-Output (Drizzle Utility)
export const selectMessageSchema = createSelectSchema(messages);

// Schema für das Erstellen einer Nachricht (Input vom Frontend)
export const createMessageSchema = z.object({
    content: z.string().min(1, "Nachricht darf nicht leer sein"),
    conversationId: z.number().int("Ungültige Conversation ID"),
});

// Typen exportieren
export type Message = z.infer<typeof selectMessageSchema>;
export type CreateMessageInput = z.infer<typeof createMessageSchema>;