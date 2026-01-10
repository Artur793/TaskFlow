import { eq, or, and, ilike, asc, desc} from "drizzle-orm";
import { Database } from "../db";

import { projects } from "../schema/projects.schema";
import { tasks } from "../schema/tasks.schema";
import { projectMembers } from "../schema/projectMembers.schema";
import { users } from "../schema/users.schema";

import {
    dbCreateProject,
    UpdateProject,
} from "../../validation/project.validation";

export type ProjectFilterOptions = {
    searchTerm?: string;
    sortBy?: 'title' | 'startDate' | 'dueDate';
    sortOrder?: 'asc' | 'desc';
};

export class ProjectRepository {
    constructor(private readonly db: Database) {}

    async getAllProjects(includeRelations = true, searchTerm = "" ) {
        let whereCondition = undefined;

        if (searchTerm) {
            const term = `%${searchTerm}%`;
            whereCondition = or(
                ilike(projects.title, term),
                ilike(projects.description, term)
            );
        }

        return this.db.query.projects.findMany({
            with: includeRelations ? { tasks: true } : undefined,
            where: whereCondition
        });
    }


    async getProjectById(id: number, includeRelations = true) {
        return this.db.query.projects.findFirst({
            where: eq(projects.id, id),
            with: includeRelations ? { tasks: true } : undefined,
        });
    }

    async getProjectsByUserId(userId: number, options: ProjectFilterOptions = {}) {
        const { searchTerm, sortBy, sortOrder = 'asc' } = options;

        // A. WHERE Bedingung (Basis + Suche)
        let whereCondition = or(
            eq(projects.createdByUserId, userId),
            eq(projectMembers.userId, userId)
        );

        if (searchTerm) {
            const term = `%${searchTerm}%`;
            whereCondition = and(
                whereCondition,
                or(             
                    ilike(projects.title, term),
                    ilike(projects.description, term)
                )
            );
        }

        // B. ORDER BY Logik
        let orderByClause = [];
        
        // Standardmäßig nach ID sortieren, falls nichts gewählt wurde (stabilisiert die Liste)
        // Oder nach sortBy Parametern:
        if (sortBy === 'title') {
            orderByClause.push(sortOrder === 'desc' ? desc(projects.title) : asc(projects.title));
        } else if (sortBy === 'startDate') {
            orderByClause.push(sortOrder === 'desc' ? desc(projects.startDate) : asc(projects.startDate));
        } else if (sortBy === 'dueDate') {
            orderByClause.push(sortOrder === 'desc' ? desc(projects.dueDate) : asc(projects.dueDate));
        } else {
            orderByClause.push(desc(projects.createdAt));
        }

        // C. DB Abfrage
        const rows = await this.db
            .select({
                projectId: projects.id,
                title: projects.title,
                description: projects.description,
                startDate: projects.startDate,
                dueDate: projects.dueDate,
                createdByUserId: projects.createdByUserId,
                createdAt: projects.createdAt,
                updatedAt: projects.updatedAt,

                taskId: tasks.id,
                taskTitle: tasks.title,
                taskStatus: tasks.status,
                taskPriority: tasks.priority,
                taskStartDate: tasks.startDate,
                taskDueDate: tasks.dueDate,
                taskDescription: tasks.description,
                taskCreatedAt: tasks.createdAt,
                taskUpdatedAt: tasks.updatedAt,
            })
            .from(projects)
            .leftJoin(
                projectMembers,
                eq(projects.id, projectMembers.projectId)
            )
            .leftJoin(tasks, eq(tasks.projectId, projects.id))
            .where(whereCondition)
            .orderBy(...orderByClause);

        // ----------------------------
        // FLAT → NESTED
        // ----------------------------
        const projectMap = new Map<number, any>();

        for (const row of rows) {
            if (!projectMap.has(row.projectId)) {
                projectMap.set(row.projectId, {
                    id: row.projectId,
                    title: row.title,
                    description: row.description,
                    startDate: row.startDate,
                    dueDate: row.dueDate,
                    createdByUserId: row.createdByUserId,
                    createdAt: row.createdAt,
                    updatedAt: row.updatedAt,
                    tasks: [],
                });
            }

            if (row.taskId) {
                projectMap.get(row.projectId).tasks.push({
                    id: row.taskId,
                    projectId: row.projectId,
                    title: row.taskTitle,
                    status: row.taskStatus,
                    priority: row.taskPriority,
                    startDate: row.taskStartDate,
                    dueDate: row.taskDueDate,
                    description: row.taskDescription,
                    createdAt: row.taskCreatedAt,
                    updatedAt: row.taskUpdatedAt,
                });
            }
        }

        return Array.from(projectMap.values());
    }

    async getProjectAuthor(projectId: number) {
        const result = await this.db
            .select({
                id: users.id,
                firstName: users.firstName,
                lastName: users.lastName,
                email: users.email,
                phoneNumber: users.phoneNumber,
                imageUrl: users.imageUrl
            })
            .from(users)
            .innerJoin(projects, eq(users.id, projects.createdByUserId))
            .where(eq(projects.id, projectId))
            .limit(1);

        return result[0] || null;
    }

    async getUsersForProject(projectId: number) {
        // 1. Projekt laden (Owner-ID holen)
        const project = await this.db.query.projects.findFirst({
            where: eq(projects.id, projectId),
        });

        if (!project) {
            return null;
        }

        // 2. Alle Mitglieder + Owner laden
        const rows = await this.db
            .select({
                id: users.id,
                firstName: users.firstName,
                lastName: users.lastName,
                email: users.email,
                imageUrl: users.imageUrl,
                phoneNumber: users.phoneNumber,
                createdAt: users.createdAt,
                updatedAt: users.updatedAt,
            })
            .from(users)
            .leftJoin(
                projectMembers,
                eq(users.id, projectMembers.userId)
            )
            .where(
                or(
                    eq(projectMembers.projectId, projectId),
                    eq(users.id, project.createdByUserId)
                )
            );

        console.log(rows);

        // Doppelte entfernen (falls Owner auch Member ist)
        const uniqueUsers = new Map<number, any>();
        for (const u of rows) {
            uniqueUsers.set(u.id, u);
        }
        return Array.from(uniqueUsers.values());
    }

    async isUserMemberOrOwner(
        projectId: number,
        userId: number
    ): Promise<boolean> {
        const result = await this.db
            .select({ id: projects.id })
            .from(projects)
            .leftJoin(
                projectMembers,
                eq(projects.id, projectMembers.projectId)
            )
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

    async create_Project(data: dbCreateProject) {
       // A. Projekt erstellen
       const [newProject] = await this.db
       .insert(projects)
       .values(data)
       .returning();

        // B. NEU: Den Ersteller automatisch als Mitglied hinzufügen
        if (newProject) {
            await this.db.insert(projectMembers).values({
                projectId: newProject.id,
                userId: data.createdByUserId,
            });
        }

        return newProject;
    }

    async update_Project(id: number, data: UpdateProject) {
        const [project] = await this.db
            .update(projects)
            .set(data)
            .where(eq(projects.id, id))
            .returning();

        return project;
    }

    async delete_Project(id: number) {
        await this.db
            .delete(projects)
            .where(eq(projects.id, id));
    }
}
