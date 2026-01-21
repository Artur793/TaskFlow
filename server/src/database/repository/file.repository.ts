import { eq, desc } from "drizzle-orm";
import { Database } from "../db";
import { files } from "../schema/files.schema";
import { CreateFile } from "../../validation/file.validation";

export class FileRepository {
    constructor(private readonly db: Database) {}

        async create(data: CreateFile) {
        const [file] = await this.db.insert(files).values(data).returning();
        
        if(!file) throw new Error("File creation failed");
        
        return this.getFileById(file.id);
    }

    async getFilesByProjectId(projectId: number) {
        return this.db.query.files.findMany({
            where: eq(files.projectId, projectId),
            orderBy: (t, { desc }) => [desc(t.createdAt)],
            with: {
                uploader: {
                    columns: {
                        firstName: true,
                        lastName: true
                    }
                }
            }
        });
    }

    async getFileById(fileId: number) {
        return this.db.query.files.findFirst({
            where: eq(files.id, fileId),
            with: {
                uploader: {
                    columns: {
                        firstName: true,
                        lastName: true
                    }
                }
            }
        });
    }

    async delete(fileId: number) {
        return this.db.delete(files).where(eq(files.id, fileId));
    }
}