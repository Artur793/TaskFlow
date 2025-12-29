import express, { Application } from "express";
import cors from "cors";

import { CreateProjectController } from "./controller/project.controller";
import { AuthController } from "./controller/auth.controller";
import { prepareAuthentication } from "./middleware/auth.middleware";
// later: TaskController, CommentController, UserController, etc.

export class App {
    private readonly app: Application;

    constructor(
        private readonly projectController: CreateProjectController,
        private readonly authController: AuthController,
        // add other controllers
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
    }

    private registerRoutes() {
        // example: projects
        // TODO: Later put these in separate route files for better organization

        this.app.post("/auth/register", (req, res) =>
            this.authController.register(req, res),
        );

        this.app.post("/auth/login", (req, res) =>
            this.authController.login(req, res),
        );

        this.app.get("/projects", (req, res) =>
            this.projectController.getProjects(req, res),
        );

        this.app.post("/projects", (req, res) =>
            this.projectController.createProjects(req, res),
        );

        this.app.get("/projects/:id", (req, res) =>
            this.projectController.getProjectById(req, res),
        );
        
        this.app.patch("/projects/:id", (req, res) =>
            this.projectController.updateProject(req, res),
        );

        this.app.delete("/projects/:id", (req, res) =>
            this.projectController.delete_Project(req, res),
        );

        // keep your health/test route or move it here:
        this.app.get("/", (_req, res) => {
            res.send("Task_flow API is running!");
        });

        
    }
}
