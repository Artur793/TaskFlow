import { pgTable, text, integer, serial, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { projects } from "./projects.schema";
import { users } from "./users.schema";

export const files = pgTable("files", {
    id: serial("id").primaryKey(),
    fileName: text("file_name").notNull(),
    filePath: text("file_path").notNull(),
    fileSize: integer("file_size").notNull(),
    mimeType: text("mime_type").notNull(),
    
    projectId: integer("project_id")
        .references(() => projects.id, { onDelete: 'cascade' })
        .notNull(),
        
    uploadedByUserId: integer("uploaded_by_user_id")
        .references(() => users.id)
        .notNull(),
        
    createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const filesRelations = relations(files, ({ one }) => ({
    project: one(projects, {
        fields: [files.projectId],
        references: [projects.id],
    }),
    uploader: one(users, {
        fields: [files.uploadedByUserId],
        references: [users.id],
    }),
}));