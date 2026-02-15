import { Router } from "express";
import multer from "multer";
import fs from "fs";

import { uploadMiddleware, uploadAvatar } from "../config/multer.config";

import { CreateProjectController } from "../controller/project.controller";
import { AuthController } from "../controller/auth.controller";
import { UserController } from "../controller/user.controller";
import { TaskController } from "../controller/task.controller";
import { CommentController } from "../controller/comment.controller";
import { TaskAssignmentController } from "../controller/taskAssignment.controller";
import { ProjectMembersController } from "../controller/projectMembers.controller";
import { NotificationController } from "../controller/notification.controller";
import { verifyAccess } from "../middleware/auth.middleware";
import { FileController } from "../controller/file.controller";
import { MessageController } from "../controller/message.controller";
import { ConversationController } from "../controller/conversation.controller";

export function createRoutes(
    projectController: CreateProjectController,
    authController: AuthController,
    userController: UserController,
    taskController: TaskController,
    commentController: CommentController,
    taskAssignmentController: TaskAssignmentController,
    projectMembersController: ProjectMembersController,
    notificationController: NotificationController,
    fileController: FileController,
    conversationController: ConversationController,
    messageController: MessageController,
): Router {
    const router = Router();

    // File Upload Route
    // 1. Upload
    router.post(
        "/projects/:projectId/files",
        verifyAccess,
        uploadMiddleware.single("file"),
        (req, res) => fileController.uploadFile(req, res),
    );

    // 2. Liste laden
    router.get("/projects/:projectId/files", verifyAccess, (req, res) =>
        fileController.getProjectFiles(req, res),
    );

    // 3. Download
    router.get("/files/:fileId/download", verifyAccess, (req, res) =>
        fileController.downloadFile(req, res),
    );

    // 4. Löschen
    router.delete("/files/:fileId", verifyAccess, (req, res) =>
        fileController.deleteFile(req, res),
    );

    // Auth (public)
    router.post("/auth/register", (req, res) => 
        authController.register(req, res)
    );

    router.post("/auth/login", (req, res) => 
        authController.login(req, res)
    );

    // User (protected)
    router.get("/users", verifyAccess, (req, res) =>
        userController.getAllUsers(req, res)
    );

    router.get("/users/:id", verifyAccess, (req, res) => 
        userController.getUser(req, res)
    );

    router.patch("/users/:id", verifyAccess, uploadAvatar.single("image"), (req, res) => 
        userController.updateUser(req, res)
    );

    router.patch("/users/:id/password", verifyAccess, (req, res) =>
        userController.changePassword(req, res),
    );

    // Projects

    // 1. "Meine Projekte" (Muss VOR /:id stehen!)
    router.get("/projects/my-projects", verifyAccess, (req, res) =>
        projectController.getUserProjects(req, res),
    );

    // Mitglieder abrufen
    router.get("/projects/:projectId/members", verifyAccess, (req, res) =>
        projectMembersController.getMembers(req, res),
    );

    // Prüfen ob User Mitglied ist
    router.get("/projects/:projectId/members/:userId", verifyAccess, (req, res) =>
        projectMembersController.checkMembership(req, res),
    );

    // Author des Projekts abrufen
    router.get("/projects/:id/author", verifyAccess, (req, res) =>
        projectController.getAuthor(req, res),
    );

    // Mitglied hinzufügen
    router.post("/projects/:projectId/members", verifyAccess, (req, res) =>
        projectMembersController.addMember(req, res),
    );

    // Mitglied entfernen
    router.delete("/projects/:projectId/members/:userId", verifyAccess, (req, res) =>
        projectMembersController.removeMember(req, res),
    );

    // 3. Standard CRUD Operationen
    router.get("/projects", verifyAccess, (req, res) => projectController.getProjects(req, res));

    router.post("/projects", verifyAccess, (req, res) =>
        projectController.createProjects(req, res),
    );

    router.get("/projects/:id", verifyAccess, (req, res) =>
        projectController.getProjectById(req, res),
    );

    // Projekt-Mitglieder abrufen
    router.get("/projects/:id/users", verifyAccess, (req, res) =>
        projectController.getUsersForProject(req, res),
    );

    router.patch("/projects/:id", verifyAccess, (req, res) =>
        projectController.updateProject(req, res),
    );

    router.delete("/projects/:id", verifyAccess, (req, res) =>
        projectController.delete_Project(req, res),
    );

    // Tasks
    router.get("/tasks", (req, res) => taskController.getTasks(req, res));
    router.get("/tasks/:id", (req, res) => taskController.getTaskById(req, res));
    router.post("/tasks", (req, res) => taskController.createTask(req, res));
    router.patch("/tasks/:id", (req, res) => taskController.updateTask(req, res));
    router.delete("/tasks/:id", (req, res) => taskController.deleteTask(req, res));

    // Task Assignments
    router.post("/tasks/:taskId/assign", (req, res) =>
        taskAssignmentController.assignUser(req, res),
    );
    router.delete("/tasks/:taskId/unassign/:userId", (req, res) =>
        taskAssignmentController.unassignUser(req, res),
    );
    router.get("/tasks/:taskId/users", (req, res) =>
        taskAssignmentController.getUsersForTask(req, res),
    );
    router.get("/users/:userId/tasks/stats/open", (req, res) =>
        taskAssignmentController.getOpenTasksCount(req, res),
    );
    router.get("/users/:userId/tasks/stats/upcoming", (req, res) =>
        taskAssignmentController.getUpcomingDeadlinesCount(req, res),
    );
    router.get("/users/:userId/tasks", (req, res) =>
        taskAssignmentController.getTasksForUser(req, res),
    );

    // Comments
    router.get("/tasks/:taskId/comments", (req, res) =>
        commentController.getCommentsByTask(req, res),
    );
    router.post("/tasks/:taskId/comments", (req, res) => commentController.createComment(req, res));
    router.post("/comments/:id/replies", (req, res) => commentController.createReply(req, res));
    router.patch("/comments/:id", (req, res) => commentController.updateComment(req, res));
    router.delete("/comments/:id", (req, res) => commentController.deleteComment(req, res));

    // Notifications (all protected)
    router.get("/notifications", verifyAccess, (req, res) =>
        notificationController.getNotifications(req, res),
    );
    router.get("/notifications/unread-count", verifyAccess, (req, res) =>
        notificationController.getUnreadCount(req, res),
    );
    router.patch("/notifications/:id/read", verifyAccess, (req, res) =>
        notificationController.markAsRead(req, res),
    );
    router.patch("/notifications/:id/read-all-entity", verifyAccess, (req, res) =>
        notificationController.markEntityNotificationsAsRead(req, res),
    );
    router.patch("/notifications/read-all", verifyAccess, (req, res) =>
        notificationController.markAllAsRead(req, res),
    );
    router.delete("/notifications/:id", verifyAccess, (req, res) =>
        notificationController.deleteNotification(req, res),
    );
    router.delete("/notifications", verifyAccess, (req, res) =>
        notificationController.deleteAllNotifications(req, res),
    );

    // Notification preferences
    router.get("/user-notification-preferences", verifyAccess, (req, res) =>
        notificationController.getPreferences(req, res),
    );
    router.patch("/user-notification-preferences", verifyAccess, (req, res) =>
        notificationController.updatePreferences(req, res),
    );
    router.patch("/user-notification-preferences/toggle-all", verifyAccess, (req, res) =>
        notificationController.toggleAllNotifications(req, res),
    );
    router.patch("/user-notification-preferences/toggle-email", verifyAccess, (req, res) =>
        notificationController.toggleEmailNotifications(req, res),
    );

    // Conversations
    router.get("/conversations", verifyAccess, (req, res) => 
        conversationController.getMyConversations(req, res)
    );
    router.post("/conversations/direct", verifyAccess, (req, res) => 
        conversationController.createDirectChat(req, res)
    );
    router.post("/conversations/group", verifyAccess, (req, res) => 
        conversationController.createGroupChat(req, res)
    );
    router.patch("/conversations/:id", verifyAccess, (req, res) => 
        conversationController.updateConversation(req, res)
    );
    router.delete("/conversations/:id", verifyAccess, (req, res) => 
        conversationController.deleteConversation(req, res)
    );

    // 2. Messages
    router.get("/conversations/:conversationId/messages", verifyAccess, (req, res) => 
        messageController.getMessages(req, res)
    );
    router.get("/messages/unread-count", verifyAccess, (req, res) =>
        messageController.getUnreadCount(req, res),
    );
    router.patch("/conversations/:conversationId/read", verifyAccess, (req, res) =>
        messageController.markConversationRead(req, res),
    );
    router.post("/messages", verifyAccess, (req, res) => 
        messageController.createMessage(req, res)
    );
    
    // Health/test route
    router.get("/", (_req, res) => {
        res.send("Task_flow API is running!");
    });

    return router;
}
