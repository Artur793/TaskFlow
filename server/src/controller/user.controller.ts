import { Request, Response } from "express";
import { UserRepository } from "../database/repository/user.repository";
import { updateUserSchema } from "../validation/user.validation";
import { PasswordHasher } from "../utils/password-hasher";
import * as fs from "fs";
import * as path from "path";

export class UserController {
    constructor(
        private readonly userRepository: UserRepository,
        private readonly passwordHasher: PasswordHasher,
    ) {}

    // GET /users?withRelations=true
    async getAllUsers(req: Request, res: Response): Promise<void> {
        const includeRelations = req.query.withRelations !== "false";
        const searchTerm = req.query.search ? String(req.query.search) : "";
        const users = await this.userRepository.getAllUsers(includeRelations, searchTerm);
        res.send(users);
    }

    // GET /users/:id  → own profile only
    async getUser(req: Request, res: Response): Promise<void> {
        const id = Number(req.params.id);

        if (!req.user) {
            res.status(401).json({ error: "Not authenticated" });
            return;
        }

        if (req.user.id !== id) {
            res.status(403).json({ error: "Can only view your own profile" });
            return;
        }

        const user = await this.userRepository.getUserById(id, false);
        if (!user) {
            res.status(404).json({ error: "User not found" });
            return;
        }

        res.send(user);
    }

    // PATCH /users/:id  → own profile only
    async updateUser(req: Request, res: Response): Promise<void> {
        const id = Number(req.params.id);
        const uploadedFile = req.file;

        // Hilfsfunktion zum Aufräumen bei Fehlern
        const cleanupFile = () => {
            if (uploadedFile && fs.existsSync(uploadedFile.path)) {
                fs.unlinkSync(uploadedFile.path);
            }
        };

        if (!req.user) {
            if (uploadedFile) fs.unlinkSync(uploadedFile.path);
            res.status(401).json({ error: "Not authenticated" });
            return;
        }

        if (req.user.id !== id) {
            if (uploadedFile) fs.unlinkSync(uploadedFile.path);
            res.status(403).json({ error: "Can only update your own profile" });
            return;
        }

        // Sicherheitscheck: Nur erlaubte Felder aktualisieren
        if (uploadedFile) {
            const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
            const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

            if (!ALLOWED_MIME_TYPES.includes(uploadedFile.mimetype)) {
                cleanupFile();
                res.status(400).json({ error: "Invalid file type. Only images are allowed." });
                return;
            }

            if (uploadedFile.size > MAX_SIZE) {
                cleanupFile();
                res.status(400).json({ error: "File too large. Max 5MB." });
                return;
            }
        }

        try {
            const updateData: Record<string, unknown> = { ...req.body };

            if (uploadedFile) {
                const relativeFsPath = path.relative(process.cwd(), uploadedFile.path);
                
                const webPath = `/${relativeFsPath.replace(/\\/g, "/")}`;

                updateData.imageUrl = webPath;

                const currentUser = await this.userRepository.getUserById(id);

                if (currentUser?.imageUrl) {

                    const oldPath = path.join(process.cwd(), currentUser.imageUrl); 

                    if (fs.existsSync(oldPath)) {
                        try {
                            fs.unlinkSync(oldPath);
                        } catch (err) {
                            console.error("Konnte altes Profilbild nicht löschen:", err);
                        }
                    }
                }
            } else if (req.body.imageUrl === "") {
                updateData.imageUrl = null;
            }

            const validatedData = updateUserSchema.parse(updateData); 
            await this.userRepository.updateUser(id, validatedData);

            const updatedUser = await this.userRepository.getUserById(id);
            res.json(updatedUser);

        } catch (error) {
            console.error(error);
            if (uploadedFile) fs.unlinkSync(uploadedFile.path);
            res.status(500).json({ error: "Update failed" });
        }
    }

    // PATCH /users/:id/password  → change own password
    async changePassword(req: Request, res: Response): Promise<void> {
        const id = Number(req.params.id);

        if (!req.user) {
            res.status(401).json({ error: "Not authenticated" });
            return;
        }

        if (req.user.id !== id) {
            res.status(403).json({ error: "Can only change your own password" });
            return;
        }

        const { newPassword } = req.body as { newPassword?: string };

        if (!newPassword || newPassword.length < 8) {
            res.status(400).json({ error: "Password must be at least 8 characters long" });
            return;
        }

        try {
            const hashedPassword = await this.passwordHasher.hashPassword(newPassword);

            const updated = await this.userRepository.updateUser(id, {
                passwordHash: hashedPassword,
            });

            if (!updated) {
                res.status(404).json({ error: "User not found" });
                return;
            }

            res.status(200).json({ success: true });
        } catch (err) {
            console.error("Error changing password:", err);
            res.status(500).json({ error: "Internal server error" });
        }
    }
}
