// src/controller/comment.controller.ts
import { Request, Response } from "express";
import { CommentRepository } from "../database/repository/comment.repository";
import { TaskRepository } from "../database/repository/task.repository";
import {
    createCommentSchema,
    updateCommentSchema,
} from "../validation/comment.validation";
import { emitNotificationEvent } from "../utils/eventEmitter";

type TaskWithAssignments = {
    id: number;
    title: string;
    assignments?: { userId: number }[];
};

export class CommentController {
    constructor(
        private readonly commentRepository: CommentRepository,
        private readonly taskRepository: TaskRepository,
    ) {}

    // GET /tasks/:taskId/comments
    async getCommentsByTask(req: Request, res: Response): Promise<void> {
        const taskId = Number(req.params.taskId);
        const task = await this.taskRepository.getTaskById(taskId, false);
        if (!task) {
            res.status(404).json({ errors: ["Task not found"] });
            return;
        }
        const comments = await this.commentRepository.getByTaskId(taskId);
        res.send(comments);
    }

    // POST /tasks/:taskId/comments
    async createComment(req: Request, res: Response): Promise<void> {
        const taskId = Number(req.params.taskId);
        const task = await this.taskRepository.getTaskById(taskId, true);
        if (!task) {
            res.status(404).json({ errors: ["Task not found"] });
            return;
        }

        const data = createCommentSchema.parse({ ...req.body, taskId });
        const comment = await this.commentRepository.create(data);

        const authorId = req.user!.id;
        const authorName = `${req.user!.firstName} ${req.user!.lastName}`;

        const taskWithAssignments = task as TaskWithAssignments;
        const assigneeIds = (taskWithAssignments.assignments ?? []).map((a) => a.userId);

        emitNotificationEvent({
            type: "task-comment-created",
            taskId,
            taskTitle: task.title,
            authorId,
            authorName,
            assigneeIds,
        });

        res.status(201).send(comment);
    }

    // POST /comments/:id/replies
    async createReply(req: Request, res: Response) {
        const parentId = Number(req.params.id);

        const parent = await this.commentRepository.getById(parentId);
        if (!parent) {
            res.status(404).json({ error: "Parent comment not found" });
            return;
        }

        const data = createCommentSchema.parse({
            ...req.body,
            taskId: parent.taskId,
            parentCommentId: parentId,
        });

        const reply = await this.commentRepository.create(data);

        const task = await this.taskRepository.getTaskById(parent.taskId, true);
        if (task && req.user) {
            const authorId = req.user.id;
            const authorName = `${req.user.firstName} ${req.user.lastName}`;
            const taskWithAssignments = task as TaskWithAssignments;
            const assigneeIds = (taskWithAssignments.assignments ?? []).map((a) => a.userId);

            emitNotificationEvent({
                type: "task-comment-created",
                taskId: task.id,
                taskTitle: task.title,
                authorId,
                authorName,
                assigneeIds,
            });
        }

        res.status(201).send(reply);
    }


    // PATCH /comments/:id
    async updateComment(req: Request, res: Response): Promise<void> {
        if (!req.user) {
            res.status(401).json({ errors: ["Unauthorized"] });
            return;
        }
        const id = Number(req.params.id);
        const userId = req.user.id;

        const existing = await this.commentRepository.getById(id);
        if (!existing) {
            res.status(404).json({ errors: ["Comment not found"] });
            return;
        }
        if (existing.authorUserId !== userId) {
            res.status(403).json({ errors: ["Not Allowed"] });
            return;
        }
        const data = updateCommentSchema.parse(req.body);
        const updated = await this.commentRepository.update(id, data);

        res.send(updated);

    }

    // DELETE /comments/:id
    async deleteComment(req: Request, res: Response): Promise<void> {
        if (!req.user) {
            res.status(401).json({ errors: ["Unauthorized"] });
            return;
        }
        const id = Number(req.params.id);
        const userId = req.user.id;

        const existing = await this.commentRepository.getById(id);
        if (!existing) {
            res.status(404).json({ errors: ["Comment not found"] });
            return;
        }

        if (existing.authorUserId !== userId) {
            res.status(403).json({ errors: ["Not Allowed"] });
            return;
        }
        await this.commentRepository.delete(id);
        res.status(204).send();
    }
}
