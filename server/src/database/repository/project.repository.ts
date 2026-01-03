import { eq } from "drizzle-orm"
// eq is a helper function to build SQL WHERE clauses (e.g. Where id = ...)
import {Database} from "../db"
// import the drizzle database instance (connection to postgres)
import { projects } from "../schema/projects.schema"
import { CreateProject, UpdateProject} from "../../validation/project.validation";
import { tasks } from "../schema/tasks.schema";
import { taskAssignments } from "../schema/taskAssignments.schema";
import { users } from "../schema/users.schema";
//utility types to automatically infer Typescript types from table definitions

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

    async create_Project(data: CreateProject) {
        const [project] = await this.db.insert(projects)
            .values(data)
            .returning(); // return the inserted row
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
 
    async getProjectsWithUsers( ) {
        let rows =  await this.db.select({
            projectId: projects.id,
            projectTitle: projects.title,
            description: projects.description,
            createdByUserId: projects.createdByUserId,
            userId: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
            phoneNumber: users.phoneNumber,
        }).from(projects)
        .leftJoin(tasks, eq(projects.id, tasks.projectId))
        .leftJoin(taskAssignments, eq(tasks.id, taskAssignments.taskId))
        .leftJoin(users, eq(taskAssignments.userId, users.id));

        const projectMap = new Map<number, any>();

        for (const row of rows) {
            if (!projectMap.has(row.projectId)) {
                projectMap.set(row.projectId, {
                    id: row.projectId,
                    title: row.projectTitle,
                    description: row.description,
                    createdByUserId: row.createdByUserId,
                    members: [],
                });
            }

            if (row.userId) {
                const project = projectMap.get(row.projectId);
                if (!project.members.find((member: any) => member.id === row.userId)) { 
                    project.members.push({
                        id: row.userId,
                        firstname: row.firstName,
                        lastname: row.lastName,
                        email: row.email,
                        phone: row.phoneNumber, 
                    });
                }
            }
        }
        return Array.from(projectMap.values());
    }
}