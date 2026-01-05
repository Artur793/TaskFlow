import { eq, desc } from "drizzle-orm";
import { projects } from "../schema/projects.schema";
import { projectMembers } from "../schema/projectMembers.schema";
import {Database} from "../db";
import { UpdateProject } from "../../validation/project.validation";

export class ProjectRepository {
    constructor(private readonly db: Database) {}

    // 1. Projekt erstellen
    async create(data: typeof projects.$inferInsert) {
        // A. Projekt erstellen
        const [newProject] = await this.db
            .insert(projects)
            .values(data)
            .returning();

        
        if (newProject) {
            await this.db.insert(projectMembers).values({
                projectId: newProject.id,
                userId: data.createdByUserId,
            });
        }

        return newProject;
    }

    // 2. Projekt aktualisieren
    async update_Project(id: number, data: UpdateProject) {
        const [updatedProject] = await this.db.update(projects)
            .set(data)
            .where(eq(projects.id, id))
            .returning();
        return updatedProject;
    }

    // 3. Projekt löschen
    async delete_Project(id: number) {
        const [deletedProject] = await this.db.delete(projects)
            .where(eq(projects.id, id))
            .returning();
        return deletedProject;
    }

    // 4. Alle Projekte finden
    async getAllProjects(includeRelations: boolean = true) {
        if (!includeRelations) {
            return this.db.query.projects.findMany({
                orderBy: [desc(projects.createdAt)],
            });
        }

        return this.db.query.projects.findMany({
            with: {
                tasks: true,
                members: {
                    with: { user: true }
                },
                owner: true
            },
            orderBy: [desc(projects.createdAt)],
        });
    }

    // 5. Einzelnes Projekt finden
    async getProjectById(id: number, includeRelations: boolean = true) {
        if (!includeRelations) {
            return this.db.query.projects.findFirst({
                where: eq(projects.id, id),
            });
        }

        return this.db.query.projects.findFirst({
            where: eq(projects.id, id),
            with: {
                tasks: true,
                members: {
                    with: { user: true }
                },
                owner: true
            },
        });
    }

    // 6. Alle Projekte eines Users finden
    async getProjectsByUserId(userId: number) {
        const rows = await this.db.query.projects.findMany({
            with: {
                members: true,
                owner: true
            },
            orderBy: [desc(projects.createdAt)],
        });

        return rows.filter(p => 
            p.createdByUserId === userId || 
            p.members.some(m => m.userId === userId)
        );
    }
}