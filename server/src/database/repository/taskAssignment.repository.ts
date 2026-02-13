// assign a task to a user
import { eq, and, like, sql, or } from "drizzle-orm";
import { taskAssignments } from "../schema/taskAssignments.schema";
import { Database } from "../db";
import { users } from "../schema/users.schema";
import { tasks } from "../schema/tasks.schema";

export type taskAssignmemtFilter = {
    priority?: string;
    status?: string;
    searchTerm?: string;
};

export class TaskAssignmentRepository {
    constructor(private readonly db: Database) {}

    // assign a User to a task
    // and return the created assigment record
    async assignUser(taskId: number, userId: number) {
        const [assignment] = await this.db
            .insert(taskAssignments) // insert into tasAssignment table
            .values({ taskId, userId }) // set taskid and userid
            .returning(); // return the created assignment
        return assignment;
    }

    // remove a user assignment from a task.
    async removeUser(taskId: number, userId: number) {
        return this.db
            .delete(taskAssignments) // delete from taskAssignments table
            .where(
                and(
                    eq(taskAssignments.taskId, taskId), // match taskId
                    eq(taskAssignments.userId, userId), // match userId
                ),
            );
    }

    // get all users assigned to a specific task
    // returns list of assignments including user details
    async getUsersForTask(taskId: number) {
        return this.db.query.taskAssignments.findMany({
            where: eq(taskAssignments.taskId, taskId), // filter by taskId
            with: { user: true }, // include related user information
        });
    }

    /**
     * Get all tasks assigned to a specific user.
     * @param userId - ID of the user
     * @returns list of assignments including task details
     */
    async getTasksForUser(userId: number, filter: taskAssignmemtFilter) {
        const conditions = [];

        if (filter.searchTerm) {
            conditions.push(like(sql`${tasks.title}`, `%${filter.searchTerm}%`));
            conditions.push(like(sql`${tasks.description}`, `%${filter.searchTerm}%`));
        }
        if (filter.status && filter.status != "all") {
            conditions.push(like(sql`${tasks.status}`, `%${filter.status}%`));
        }
        if (filter.priority && filter.priority != "all") {
            conditions.push(like(sql`${tasks.priority}`, `%${filter.priority}%`));
        }

        const rows = await this.db
            .select({
                id: tasks.id,
                title: tasks.title,
                projectId: tasks.projectId,
                description: tasks.description,
                priority: tasks.priority,
                status: tasks.status,
                startDate: tasks.startDate,
                dueDate: tasks.dueDate,
                position: tasks.position,
            })
            .from(taskAssignments)
            .innerJoin(users, eq(users.id, taskAssignments.userId))
            .innerJoin(tasks, eq(tasks.id, taskAssignments.taskId))
            .where(and(or(...conditions), eq(taskAssignments.userId, userId)));

        return rows;
    }
}
