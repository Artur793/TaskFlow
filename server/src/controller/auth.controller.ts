import { Request, Response } from "express";
import { UserRepository } from "../database/repository/user.repository";
import { Jwt } from "../utils/jwt";
import { PasswordHasher } from "../utils/password-hasher";
import {
    registerSchema,
    loginSchema,
} from "../validation/user.validation";

export class AuthController {
    constructor(
        private readonly userRepository: UserRepository,
        private readonly passwordHasher: PasswordHasher,
        private readonly jwt: Jwt,
    ) {}

    async register(req: Request, res: Response): Promise<void> {
        try {
            const data = registerSchema.parse(req.body);
            console.log(data);

            const existingUser = await this.userRepository.getUserByEmail(
                data.email,
            );
            if (existingUser) {
                res.status(400).json({ error: "User already exists" });
                return;
            }

            const hashedPassword = await this.passwordHasher.hashPassword(
                data.password,
            );

            const createdUser = await this.userRepository.createUser({
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
                passwordHash: hashedPassword,
                imageUrl: data.imageUrl,
                phoneNumber: data.phoneNumber,
            });

            res.status(201).json({ user: createdUser });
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

    async login(req: Request, res: Response): Promise<void> {
        try {
            const data = loginSchema.parse(req.body);

            const user = await this.userRepository.getUserByEmail(data.email);
            if (!user) {
                res.status(401).json({ error: "Invalid credentials" });
                return;
            }

            const matchingPassword =
                await this.passwordHasher.comparePasswordWithHash(
                    data.password,
                    user.passwordHash,
                );
            if (!matchingPassword) {
                res.status(401).json({ error: "Invalid credentials" });
                return;
            }

            const token = this.jwt.generateToken({
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
            });

            res.status(200).json({ accessToken: token });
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
