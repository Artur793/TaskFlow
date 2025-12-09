// assign a task to a user
import { eq, and} from "drizzle-orm"
import {taskAssignments} from "../schema/taskAssignments.schema";
import {Database} from "../db";


export class TaskAssignmentRepository {
    constructor(private readonly db : Database) {
    }

    // assign a User to a task
    // and return the created assigment record
    async assignUser (taskId: number , userId: number) {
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
                    eq(taskAssignments.userId, userId)  // match userId
                )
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
    async getTasksForUser(userId: number) {
        return this.db.query.taskAssignments.findMany({
            where: eq(taskAssignments.userId, userId), // filter by userId
            with: { task: true }, // include related task information
        });
    }
}
