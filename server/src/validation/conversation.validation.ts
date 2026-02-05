import { z } from "zod";

// Schema, um einen neuen 1-zu-1 Chat zu starten
export const createDirectChatSchema = z.object({
    targetUserId: z.number().int("Ungültige User ID"),
});

// Schema, um eine neue Gruppenunterhaltung zu erstellen
export const createGroupChatSchema = z.object({
    name: z.string().min(1, "Gruppenname ist erforderlich"),
    participantIds: z.array(z.number().int()).min(1, "Wähle mindestens einen weiteren Teilnehmer"),
});

// Schema zum Bearbeiten (z.B. Umbenennen)
export const updateConversationSchema = z.object({
    name: z.string().min(1, "Name darf nicht leer sein").optional(),
});

// Typen exportieren
export type CreateDirectChatInput = z.infer<typeof createDirectChatSchema>;
export type UpdateConversationInput = z.infer<typeof updateConversationSchema>;