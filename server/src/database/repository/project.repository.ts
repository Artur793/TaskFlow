import { eq } from "drizzle-orm"
// eq is a helper function to build SQL WHERE clauses (e.g. Where id = ...)
import {Database} from "../db"
// import the drizzle database instance (connection to postgres)
import { projects } from "../schema/projects.schema"
import { CreateProject, UpdateProject} from "../../validation/project.validation";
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
}