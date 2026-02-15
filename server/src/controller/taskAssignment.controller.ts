import { Request, Response } from "express";
import { z } from "zod";

import { TaskAssignmentRepository } from "../database/repository/taskAssignment.repository";
import { TaskRepository } from "../database/repository/task.repository";
import { UserRepository } from "../database/repository/user.repository";
import { ProjectMemberRepository } from "../database/repository/projectMembers.repository";
import { emitNotificationEvent } from "../utils/eventEmitter";

export class TaskAssignmentController {
    constructor(
        private readonly taskAssignmentRepository: TaskAssignmentRepository,
        private readonly taskRepository: TaskRepository,
        private readonly userRepository: UserRepository,
        private readonly projectMemberRepository: ProjectMemberRepository,
    ) {}

    /**
     * POST /tasks/:taskId/assign
     * Body: { userId: number }
     */

    async assignUser(req: Request, res: Response) {
        const validatedTaskId = z.coerce.number().parse(req.params.taskId);
        const validatedUserId = z.coerce.number().parse(req.body.userId);
        // check if the task exists
        const task = await this.taskRepository.getTaskById(validatedTaskId);
        if (!task) {
            return res.status(404).json({ errors: "Task not found" });
        }

        // if the user exists
        const user = await this.userRepository.getUserById(validatedUserId);
        if (!user) {
            return res.status(404).json({ errors: "user not found" });
        }

        //Check - Ist der User Mitglied im Projekt des Tasks?
        const isMember = await this.projectMemberRepository.isMember(
            task.projectId,
            validatedUserId,
        );

        if (!isMember) {
            return res.status(400).json({
                errors: "User is not a member of the project and cannot be assigned to this task.",
            });
        }

        // create assignment between user and task
        const assignment = await this.taskAssignmentRepository.assignUser(
            validatedTaskId,
            validatedUserId,
        );

        // Notification-Event auslösen
        const assignedById = req.user!.id;
        if (assignedById !== validatedUserId) {
            const assignedByName = `${req.user!.firstName} ${req.user!.lastName}`;
            emitNotificationEvent({
                type: "user-assigned-to-task",
                userId: validatedUserId,
                taskId: validatedTaskId,
                taskTitle: task.title,
                projectId: task.projectId,
                assignedByName,
            });
        }

        res.status(200).json({ assignment });
    }

    /**
     * DELETE /tasks/:taskId/unassign/:userId
     */
    async unassignUser(req: Request, res: Response) {
        const validatedUserId = z.coerce.number().parse(req.params.userId);
        const validatedTaskId = z.coerce.number().parse(req.params.taskId);

        // Load task for title/project and check existence
        const task = await this.taskRepository.getTaskById(validatedTaskId);
        if (!task) {
            return res.status(404).json({ errors: "Task not found" });
        }

        await this.taskAssignmentRepository.removeUser(validatedTaskId, validatedUserId);

        const unassignedById = req.user!.id;
        if (unassignedById !== validatedUserId) {
            const unassignedByName = `${req.user!.firstName} ${req.user!.lastName}`;
            emitNotificationEvent({
                type: "user-unassigned-from-task",
                userId: validatedUserId,
                taskId: validatedTaskId,
                taskTitle: task.title,
                projectId: task.projectId,
                unassignedByName,
            });
        }

        res.status(204).send();
    }


    /**
     * GET /tasks/:taskId/users
     * Returns all users assigned to a given task
     */
    async getUsersForTask(req: Request, res: Response) {
        const validatedTaskId = z.coerce.number().parse(req.params.taskId);
        const users = await this.taskAssignmentRepository.getUsersForTask(validatedTaskId);
        res.json(users);
    }

    /**
     * GET /users/:userId/tasks
     * Returns all tasks assigned to a given user
     */
    async getTasksForUser(req: Request, res: Response) {
        const validatedUserId = z.coerce.number().parse(req.params.userId);

        const filter = {
            searchTerm: req.query.search ? String(req.query.search) : "",
            status: req.query.status ? String(req.query.status) : "",
            priority: req.query.priority ? String(req.query.priority) : "",
        };

        const tasks = await this.taskAssignmentRepository.getTasksForUser(validatedUserId, filter);
        res.json(tasks);
    }

    /**
     * GET /users/:userId/tasks/stats/open
     * Returns count of open tasks assigned to user
     */
    async getOpenTasksCount(req: Request, res: Response) {
        const validatedUserId = z.coerce.number().parse(req.params.userId);
        
        // Sicherheit: Prüfen ob der abfragende User auch der User in der URL ist
        if (req.user?.id !== validatedUserId) {
                return res.status(403).json({ errors: "Forbidden" });
        }

        const count = await this.taskAssignmentRepository.getOpenAssignedTasksCount(validatedUserId);
        res.json({ count });
    }

     /**
     * GET /users/:userId/tasks/stats/upcoming
     * Returns count of assigned tasks due in the next 7 days
     */
     async getUpcomingDeadlinesCount(req: Request, res: Response) {
        const validatedUserId = z.coerce.number().parse(req.params.userId);

        if (req.user?.id !== validatedUserId) {
            return res.status(403).json({ errors: "Forbidden" });
        }

        const count = await this.taskAssignmentRepository.getUpcomingDeadlinesCount(validatedUserId);
        res.json({ count });
    }
}
