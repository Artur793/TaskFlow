import { Request, Response } from "express";
import { ProjectRepository } from "../database/repository/project.repository";
import { ProjectMemberRepository } from "../database/repository/projectMembers.repository";
import { emitNotificationEvent } from "../utils/eventEmitter";

export class ProjectMembersController {
    constructor(
        private readonly projectRepository: ProjectRepository,
        private readonly projectMemberRepository: ProjectMemberRepository,
    ) {}

    // GET /projects/:projectId/members
    async getMembers(req: Request, res: Response) {
        const projectId = parseInt(req.params.projectId);

        if (isNaN(projectId)) {
            res.status(400).json({ errors: "Invalid project ID" });
            return;
        }

        try {
            // Optional: Prüfen ob Projekt existiert oder User Zugriff hat
            const members = await this.projectMemberRepository.getMembersByProjectId(projectId);
            res.json(members);
        } catch (error) {
            console.error(error);
            res.status(500).json({ errors: "Could not fetch members" });
        }
    }

    // GET /projects/:projectId/members/:userId
    async checkMembership(req: Request, res: Response) {
        const projectId = parseInt(req.params.projectId);
        const userId = parseInt(req.params.userId);

        if (isNaN(projectId) || isNaN(userId)) {
            res.status(400).json({ errors: "Invalid project ID or user ID" });
            return;
        }

        try {
            const member = await this.projectMemberRepository.isMember(projectId, userId);

            if (member) {
                res.json({ isMember: true, member });
            } else {
                res.json({ isMember: false });
            }
        } catch (error) {
            console.error(error);
            res.status(500).json({ errors: "Could not check membership" });
        }
    }

    // POST /projects/:projectId/members
    // Body: { userId: number }
    async addMember(req: Request, res: Response) {
        const projectId = parseInt(req.params.projectId);
        const { userId } = req.body;

        if (isNaN(projectId) || !userId) {
            res.status(400).json({ errors: "Invalid input" });
            return;
        }

        try {
            // 1. Projekt laden um Owner zu prüfen
            const project = await this.projectRepository.getProjectById(projectId);
            if (!project) {
                res.status(404).json({ errors: "Project not found" });
                return;
            }

            // 2. Nur der Owner darf Mitglieder hinzufügen
            if (project.createdByUserId !== req.user!.id) {
                res.status(403).json({
                    errors: "Forbidden: Only the project owner can add members",
                });
                return;
            }

            // 3. Mitglied hinzufügen
            const newMember = await this.projectMemberRepository.addMember(projectId, userId);

            // 4. Notification-Event auslösen
            const addedByName = `${req.user!.firstName} ${req.user!.lastName}`;
            emitNotificationEvent({
                type: "user-added-to-project",
                userId,
                projectId,
                projectTitle: project.title,
                addedByName,
            });

            res.status(201).json(newMember);
        } catch (error) {
            console.error(error);
            res.status(500).json({ errors: "Could not add member" });
        }
    }

    // DELETE /projects/:projectId/members/:userId
    async removeMember(req: Request, res: Response) {
        const projectId = parseInt(req.params.projectId);
        const userIdToRemove = parseInt(req.params.userId);

        if (isNaN(projectId) || isNaN(userIdToRemove)) {
            res.status(400).json({ errors: "Invalid IDs" });
            return;
        }

        try {
            // 1. Projekt laden
            const project = await this.projectRepository.getProjectById(projectId);
            if (!project) {
                res.status(404).json({ errors: "Project not found" });
                return;
            }

            // 2. Nur der Owner darf Mitglieder entfernen (oder der User entfernt sich selbst)
            const isOwner = project.createdByUserId === req.user!.id;
            const isSelf = userIdToRemove === req.user!.id;

            if (!isOwner && !isSelf) {
                res.status(403).json({ errors: "Forbidden: You cannot remove this member" });
                return;
            }

            // 3. Entfernen
            await this.projectMemberRepository.removeMember(projectId, userIdToRemove);

            // 4. Notification-Event auslösen (nur wenn jemand anderes dich entfernt)
            if (userIdToRemove !== req.user!.id) {
                const removedByName = `${req.user!.firstName} ${req.user!.lastName}`;
                emitNotificationEvent({
                    type: "user-removed-from-project",
                    userId: userIdToRemove,
                    projectId,
                    projectTitle: project.title,
                    removedByName,
                });
            }
            res.status(204).send();
        } catch (error) {
            console.error(error);
            res.status(500).json({ errors: "Could not remove member" });
        }
    }
}
