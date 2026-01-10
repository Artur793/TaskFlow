import express, { Application } from "express";
import session from "express-session";
import cors from "cors";

import { CreateProjectController } from "./controller/project.controller";
import { AuthController } from "./controller/auth.controller";
import { UserController } from "./controller/user.controller";
import { TaskController } from "./controller/task.controller";
import { CommentController } from "./controller/comment.controller";
import { TaskAssignmentController } from "./controller/taskAssignment.controller";
import { ProjectMembersController } from "./controller/projectMembers.controller";

import { prepareAuthentication, verifyAccess } from "./middleware/auth.middleware";
import { ENV } from "./config/env.config";

export class App {
    private readonly app: Application;

    constructor(
        private readonly projectController: CreateProjectController,
        private readonly authController: AuthController,
        private readonly userController: UserController,
        private readonly taskController: TaskController,
        private readonly commentController: CommentController,
        private readonly taskAssignmentController: TaskAssignmentController,
        private readonly projectMembersController: ProjectMembersController,
    ) {
        this.app = express();
        this.registerMiddlewares();
        this.registerRoutes();
    }

    get expressApp(): Application {
        return this.app;
    }

    private registerMiddlewares() {
        this.app.use(cors());
        this.app.use(express.json());
        this.app.use(prepareAuthentication);
        this.app.use(session({
            secret: ENV.JWT_SECRET,
            resave: false,
            saveUninitialized: true,
            cookie: {
                httpOnly: true,
                secure: false,        // true if HTTPS
                maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
            }
        }));
    }

    private registerRoutes() {

        // Auth (public)
        this.app.post("/auth/register", (req, res) =>
            this.authController.register(req, res),
        );

        this.app.post("/auth/login", (req, res) =>
            this.authController.login(req, res),
        );

        // User (protected)
        this.app.get("/users", verifyAccess, (req, res) =>
            this.userController.getAllUsers(req, res),
        );
        this.app.get("/users/:id", verifyAccess, (req, res) =>
            this.userController.getUser(req, res),
        );
        this.app.patch("/users/:id", verifyAccess, (req, res) =>
            this.userController.updateUser(req, res),
        );
        this.app.patch("/users/:id/password", verifyAccess, (req, res) =>
            this.userController.changePassword(req, res),
        );

        // Projects

        // 1. "Meine Projekte" (Muss VOR /:id stehen!)
        this.app.get("/projects/my-projects", verifyAccess, (req, res) => 
            this.projectController.getUserProjects(req, res)
        );

        // Mitglieder abrufen
        this.app.get("/projects/:projectId/members", verifyAccess, (req, res) => 
            this.projectMembersController.getMembers(req, res)
        );

        // Prüfen ob User Mitglied ist
        this.app.get("/projects/:projectId/members/:userId", verifyAccess, (req, res) => 
            this.projectMembersController.checkMembership(req, res)
        );

        // Author des Projekts abrufen
        this.app.get("/projects/:id/author", verifyAccess, (req, res) => 
            this.projectController.getAuthor(req, res)
        );

        // Mitglied hinzufügen
        this.app.post("/projects/:projectId/members", verifyAccess, (req, res) => 
            this.projectMembersController.addMember(req, res)
        );

        // Mitglied entfernen
        this.app.delete("/projects/:projectId/members/:userId", verifyAccess, (req, res) => 
            this.projectMembersController.removeMember(req, res)
        );

        // 3. Standard CRUD Operationen
        this.app.get("/projects", verifyAccess, (req, res) => 
            this.projectController.getProjects(req, res)
        );

        this.app.post("/projects", verifyAccess, (req, res) => 
            this.projectController.createProjects(req, res)
        );

        this.app.get("/projects/:id", verifyAccess, (req, res) => 
            this.projectController.getProjectById(req, res)
        );

        //  Projekt-Mitglieder abrufen
        this.app.get("/projects/:id/users", verifyAccess, (req, res) =>
            this.projectController.getUsersForProject(req, res)
        );

        this.app.patch("/projects/:id", verifyAccess, (req, res) => 
            this.projectController.updateProject(req, res)
        );

        this.app.delete("/projects/:id", verifyAccess, (req, res) => 
            this.projectController.delete_Project(req, res)
        );

        // Tasks
        this.app.get("/tasks", (req, res) =>
            this.taskController.getTasks(req, res),
        );
        this.app.get("/tasks/:id", (req, res) =>
            this.taskController.getTaskById(req, res),
        );
        this.app.post("/tasks", (req, res) =>
            this.taskController.createTask(req, res),
        );
        this.app.patch("/tasks/:id", (req, res) =>
            this.taskController.updateTask(req, res),
        );
        this.app.delete("/tasks/:id", (req, res) =>
            this.taskController.deleteTask(req, res),
        );

        // Task Assignments
        this.app.post("/tasks/:taskId/assign", (req, res) =>
            this.taskAssignmentController.assignUser(req, res),
        );
        this.app.delete("/tasks/:taskId/unassign/:userId", (req, res) =>
            this.taskAssignmentController.unassignUser(req, res),
        );
        this.app.get("/tasks/:taskId/users", (req, res) =>
            this.taskAssignmentController.getUsersForTask(req, res),
        );
        this.app.get("/users/:userId/tasks", (req, res) =>
            this.taskAssignmentController.getTasksForUser(req, res),
        );

        // Comments
        this.app.get("/tasks/:taskId/comments", (req, res) =>
            this.commentController.getCommentsByTask(req, res),
        );
        this.app.post("/tasks/:taskId/comments", (req, res) =>
            this.commentController.createComment(req, res),
        );
        this.app.post("/comments/:id/replies", (req, res) =>
            this.commentController.createReply(req, res),
        );
        this.app.patch("/comments/:id", (req, res) =>
            this.commentController.updateComment(req, res),
        );
        this.app.delete("/comments/:id", (req, res) =>
            this.commentController.deleteComment(req, res),
        );

        // keep your health/test route or move it here:
        this.app.get("/", (_req, res) => {
            res.send("Task_flow API is running!");
        });

        
    }
}
