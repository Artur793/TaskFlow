import { Request, Response } from "express";
import { UserRepository } from "../database/repository/user.repository";
import { updateUserSchema } from "../validation/user.validation";
import { PasswordHasher } from "../utils/password-hasher";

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

        if (!req.user) {
            res.status(401).json({ error: "Not authenticated" });
            return;
        }

        if (req.user.id !== id) {
            res.status(403).json({ error: "Can only update your own profile" });
            return;
        }

        if (req.body.imageUrl === "") {
            req.body.imageUrl = null;
        }

        try {
            const data = updateUserSchema.parse(req.body);
            const updated = await this.userRepository.updateUser(id, data);

            if (!updated) {
                res.status(404).json({ error: "User not found" });
                return;
            }

            res.send(updated);
        } catch (err: unknown) {
            if (err instanceof Error && "issues" in err) {
                res.status(400).json({
                    error: (err as { issues: Array<{ message: string }> }).issues?.[0]?.message ?? "Validation error",
                });
                return;
            }
            throw err;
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
