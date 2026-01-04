import { eq, or, and} from "drizzle-orm"
import {Database} from "../db"
import { projects } from "../schema/projects.schema"
import { CreateProject, UpdateProject} from "../../validation/project.validation";
import { projectMembers } from "../schema/projectMembers.schema";


export class ProjectRepository  {
    constructor(private readonly db: Database) {}

    async getAllProjects(includeRelations = true ) {
        return this.db.query.projects.findMany({
            //if includeRelations = true , also fetch related "tasks"
            with: includeRelations ? {tasks: true } : undefined,
        });
    }

    async getProjectById(id: number, includeRelations = true ) {
        return this.db.query.projects.findFirst({
            where: eq(projects.id, id),
            // WHERE projects.id = id
            with: includeRelations ? {tasks: true } : undefined,
        })
    }

    async getProjectsByUserId(userId: number) {
        return await this.db.select({
            id: projects.id,
            title: projects.title,
            startDate: projects.startDate,
            dueDate: projects.dueDate,
            description: projects.description,
            createdByUserId: projects.createdByUserId,
            createdAt: projects.createdAt,
            updatedAt: projects.updatedAt
        })
        .from(projects)
        // Left Join, um zu prüfen, ob der User in der Member-Tabelle steht
        .leftJoin(projectMembers, eq(projects.id, projectMembers.projectId))
        .where(
            or(
                // Bedingung 1: User ist der Ersteller (Owner)
                eq(projects.createdByUserId, userId),
                // Bedingung 2: User ist als Mitglied eingetragen
                eq(projectMembers.userId, userId)
            )
        )
        // Group By ist wichtig, falls ein User Owner UND Member wäre (sollte nicht passieren, aber sicher ist sicher),
        // damit das Projekt nicht doppelt in der Liste auftaucht.
        .groupBy(projects.id);
    }

    async addProjectMember(projectId: number, userId: number) {
       
        await this.db.insert(projectMembers)
            .values({
                projectId,
                userId
            })
            .onConflictDoNothing(); 
    }

    async removeProjectMember(projectId: number, userId: number) {
        await this.db.delete(projectMembers)
            .where(
                and(
                    eq(projectMembers.projectId, projectId),
                    eq(projectMembers.userId, userId)
                )
            );
    }

    async isUserMemberOrOwner(projectId: number, userId: number): Promise<boolean> {
        const result = await this.db.select({ id: projects.id })
            .from(projects)
            .leftJoin(projectMembers, eq(projects.id, projectMembers.projectId))
            .where(
                and(
                    eq(projects.id, projectId),
                    or(
                        eq(projects.createdByUserId, userId),
                        eq(projectMembers.userId, userId)
                    )
                )
            )
            .limit(1);

        return result.length > 0;
    }

    async create_Project(data: CreateProject) {
        const [project] = await this.db.insert(projects)
            .values(data)
            .returning();
        return project;
    }

    async update_Project(id: number , data: UpdateProject) {
        const [project] = await this.db.update(projects)
            .set(data) // update fields with provided data
            .where(eq(projects.id, id))
            .returning(); //return the updated row
        return project;
    }

    async delete_Project(id: number) {
        await this.db.delete(projects)
            .where(eq(projects.id, id));
    }
}