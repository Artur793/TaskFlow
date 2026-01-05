import { eq, or, and, like, sql } from "drizzle-orm"
import {Database} from "../db"
import { projects } from "../schema/projects.schema"
import { CreateProject, UpdateProject, dbCreateProject } from "../../validation/project.validation";
import { projectMembers } from "../schema/projectMembers.schema";
import { users } from "../schema/users.schema";
import { tasks } from "../schema/tasks.schema";
import { taskAssignments } from "../schema/taskAssignments.schema";
import { alias } from "drizzle-orm/pg-core";


export interface ProjectFilter {
    searchTerm?: string,
}

export class ProjectRepository  {
    constructor(private readonly db: Database) {}

    async getAllProjects(includeRelations = true, searchTerm = "" ) {
        const lowerSearch = searchTerm.toLowerCase();

        let conditions = [];
        if (searchTerm) {
            conditions.push(like(sql`LOWER(${projects.title})`, `%${lowerSearch}%`));
            conditions.push(like(sql`LOWER(${projects.description})`, `%${lowerSearch}%`));
        }

        const rows = await this.db.query.projects.findMany({
            with: includeRelations ? { tasks: true} : undefined,
            where: searchTerm ? or(...conditions) : undefined
        })

        return rows;
    }

    async getProjectById(id: number, includeRelations = true ) {
        return this.db.query.projects.findFirst({
            where: eq(projects.id, id),
            // WHERE projects.id = id
            with: includeRelations ? {tasks: true, members: true } : undefined,
        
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

    async create_Project(data: dbCreateProject) { 
        const project = await this.db.insert(projects).values(data).returning();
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
 
    async getProjectsWithUsersByUser(userId: number, searchTerm = "") {

        const lowerSearch = searchTerm.toLowerCase();

        const creator = alias(users, "creator"); 
        let conditions = []

        if (searchTerm) {
            conditions.push(like(sql`LOWER(${creator.firstName} || ' ' || ${creator.lastName})`, `%${lowerSearch}%`)); 
            conditions.push(like(sql`LOWER(${users.firstName} || ' ' || ${users.lastName})`, `%${lowerSearch}%`)); 
            conditions.push(like(sql`LOWER(${projects.title})`, `%${lowerSearch}%`));
            conditions.push(like(sql`LOWER(${projects.description})`, `%${lowerSearch}%`));
        }

        let rows =  await this.db.select({
            projectId: projects.id,
            projectTitle: projects.title,
            description: projects.description,

            createdByUserId: projects.createdByUserId,
            creatorFirstName: creator.firstName,
            creatorLastName: creator.lastName,
            creatorEmail: creator.email,
            creatorPhoneNumber: creator.phoneNumber,

            userId: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
            phoneNumber: users.phoneNumber,
        }).from(projects)
        .leftJoin(creator, eq(projects.createdByUserId, creator.id))
        .leftJoin(projectMembers, eq(projects.id, projectMembers.projectId))
        .leftJoin(users, eq(projectMembers.userId, users.id))
        // Um auch den Project Owner zu bekommen, der ja nicht in der Member-Tabelle steht
        .where(
            and(
                searchTerm ? or(...conditions) : undefined,
                or(
                    eq(projects.createdByUserId, userId),
                    eq(projectMembers.userId, userId)
                )
            )
        )

        const projectMap = new Map<number, any>();

        for (const row of rows) {
            if (!projectMap.has(row.projectId)) {
                projectMap.set(row.projectId, {
                    id: row.projectId,
                    title: row.projectTitle,
                    description: row.description,

                    createdByUserId: row.createdByUserId,
                    creatorFirstName: row.creatorFirstName,
                    creatorLastName: row.creatorLastName,
                    creatorEmail: row.creatorEmail,
                    creatorPhoneNumber: row.creatorPhoneNumber,

                    members: [],
                });
            }

            if (row.userId) {
                const project = projectMap.get(row.projectId);
                if (!project.members.find((member: any) => member.id === row.userId)) { 
                    project.members.push({
                        id: row.userId,
                        firstName: row.firstName,
                        lastName: row.lastName,
                        email: row.email,
                        phone: row.phoneNumber, 
                    });
                }
            }
        }
        return Array.from(projectMap.values());
    }
}