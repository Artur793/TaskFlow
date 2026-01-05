import { Request, Response} from 'express';
import { z } from "zod";

import { TaskAssignmentRepository } from '../database/repository/taskAssignment.repository';
import {TaskRepository} from "../database/repository/task.repository";
import {UserRepository} from "../database/repository/user.repository";
import {ProjectRepository} from "../database/repository/project.repository";
import type { taskAssignmemtFilter } from '../database/repository/taskAssignment.repository';


export class TaskAssignmentController {
    constructor(private readonly taskAssignmentRepository: TaskAssignmentRepository,
                private readonly taskRepository: TaskRepository,
                private readonly userRepository: UserRepository,
                private readonly projectRepository: ProjectRepository, ) {}

    /**
     * POST /tasks/:taskId/assign
     * Body: { userId: number }
     *
     * Example:
     *   POST /tasks/5/assign
     *   { "userId": 3 }
     */

    async assignUser (req: Request, res: Response) {
        const validatedTaskId = z.coerce.number().parse(req.params.taskId);
        const validatedUserId = z.coerce.number().parse(req.body.userId);
        // check if the task exists
        const task = await this.taskRepository.getTaskById(validatedTaskId);
        if(!task){
            return res.status(404).json({errors:'Task not found'});
        }

        // if the user exists
        const user = await this.userRepository.getUserById(validatedUserId);
        if(!user){
            return res.status(404).json({errors:'user not found'});
        }

        //Check - Ist der User Mitglied im Projekt des Tasks?
        const isMember = await this.projectRepository.isUserMemberOrOwner(task.projectId, validatedUserId);
    
        if (!isMember) {
            return res.status(400).json({ 
                errors: 'User is not a member of the project and cannot be assigned to this task.' 
            });
        }

        // create assignment between user and task
        const assignment = await this.taskAssignmentRepository.assignUser(validatedTaskId,validatedUserId);
        res.status(200).json({assignment});

    }

    /**
     * DELETE /tasks/:taskId/unassign/:userId
     *
     * Example:
     *   DELETE /tasks/5/unassign/3
     */
    async unassignUser (req: Request, res: Response) {
        const validatedUserId = z.coerce.number().parse(req.params.userId);
        const validatedTaskId = z.coerce.number().parse(req.params.taskId);

        await this.taskAssignmentRepository.removeUser(validatedTaskId, validatedUserId);
        res.status(204).send();
    }

    /**
     * GET /tasks/:taskId/users
     * → Returns all users assigned to a given task
     */
    async getUsersForTask(req: Request, res: Response) {
        const validatedTaskId = z.coerce.number().parse(req.params.taskId);
        const users = await this.taskAssignmentRepository.getUsersForTask(validatedTaskId);
        res.json(users);
    }

    /**
     * GET /users/:userId/tasks
     * → Returns all tasks assigned to a given user
     */
    async getTasksForUser(req: Request, res: Response) {
        const validatedUserId = z.coerce.number().parse(req.params.userId);


        const filter = {
            searchTerm: req.query.search ? String(req.query.search) : "",
            status: req.query.status ? String(req.query.status) : "",
            priority: req.query.priority ? String(req.query.priority) : ""
        }

        const tasks = await this.taskAssignmentRepository.getTasksForUser(validatedUserId, filter);
        res.json(tasks);
    }
}