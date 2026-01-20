import { eq, and } from "drizzle-orm";
import { tasks } from "../schema/tasks.schema";
import { comments } from "../schema/comments.schema";
import { taskAssignments } from "../schema/taskAssignments.schema";
import { Database } from "../db";
import { CreateTask, UpdateTask } from "../../validation/task.validation";

export class TaskRepository {
    constructor(private readonly db: Database) {}

    async getAllTasks(includeRelations = true) {
        return this.db.query.tasks.findMany({
            with: includeRelations
                ? {
                      comments: true, // include related comments
                      assignments: {
                          with: { user: true }, // include the related assignment with users details
                      },
                      project: true,
                  }
                : undefined, // if false , no relations are included
        });
    }

    async getTaskById(id: number, includeRelations = true) {
        return this.db.query.tasks.findFirst({
            where: eq(tasks.id, id),
            with: includeRelations
                ? {
                      comments: true,
                      assignments: {
                          with: { user: true },
                      },
                      project: true,
                  }
                : undefined,
        });
    }

    // Fetch all tasks belonging to a specific project, optionally including relations
    async getByProjectId(projectId: number, includeRelations = true) {
        return this.db.query.tasks.findMany({
            where: eq(tasks.projectId, projectId), // filter by project ID
            with: includeRelations
                ? {
                      comments: true,
                      assignments: {
                          with: { user: true },
                      },
                  }
                : undefined,
        });
    }

    // Create a new task using validated input data
    async create(data: CreateTask) {
        const [task] = await this.db
            .insert(tasks) // insert into tasks table
            .values(data) // set values from CreateTask object
            .returning(); // return the created task
        return task;
    }

    // Update an existing task by ID with validated input data
    async update(id: number, data: UpdateTask) {
        const [updated] = await this.db
            .update(tasks) // update tasks table
            .set(data) // set new values from UpdateTask object
            .where(eq(tasks.id, id)) // filter by task ID
            .returning(); // return the updated task
        return updated;
    }

    // Delete a task by its ID
    async delete(id: number) {
        return this.db.delete(tasks).where(eq(tasks.id, id));
    }
}
