import { Request, Response } from "express";
import { UserRepository } from "../database/repository/user.repository";
import { updateUserSchema } from "../validation/user.validation";

export class UserController {
    constructor(private readonly userRepository: UserRepository) {}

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

        try {
            const data = updateUserSchema.parse(req.body);
            const updated = await this.userRepository.updateUser(id, data);

            if (!updated) {
                res.status(404).json({ error: "User not found" });
                return;
            }

            res.send(updated);
        } catch (err) {
            if (err instanceof Error && "issues" in err) {
                res.status(400).json({
                    error: (err as any).issues?.[0]?.message ?? "Validation error",
                });
                return;
            }
            throw err;
        }
    }
}
