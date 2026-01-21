import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { files } from "../database/schema/files.schema";
import type { InferInsertModel } from "drizzle-orm";

// Schema für SELECT Abfragen (validiert Daten aus der DB)
export const selectFileSchema = createSelectSchema(files);

// Schema für INSERT (validiert Daten bevor sie in die DB gehen)
export const createFileSchema = createInsertSchema(files, {
    fileName: z.string().min(1),
    filePath: z.string().min(1),
    fileSize: z.number().int().nonnegative(),
    mimeType: z.string().min(1),
    projectId: z.number().int().positive(),
    uploadedByUserId: z.number().int().positive(),
});

// Types ableiten
export type DbFile = z.infer<typeof selectFileSchema>;
export type CreateFile = z.infer<typeof createFileSchema>;
export type dbCreateFile = InferInsertModel<typeof files>;
