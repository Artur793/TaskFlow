import { NextFunction, Request, RequestHandler, Response } from "express";
import { DI } from "../dependency-injection";

export const prepareAuthentication = async (
    req: Request,
    _res: Response,
    next: NextFunction,
) => {
    const authHeader = req.get("Authorization");

    if (authHeader) {
        try {
            // The whole header as the token
            const token = DI.utils.jwt.verifyToken(authHeader);
            const user = await DI.repositories.user.getUserById(token.id);

            if (!user) {
                throw new Error("User not found");
            }

            req.user = user;
            req.token = token;
        } catch (err) {
            console.error("Auth error:", err);
        }
    }

    next();
};

export const verifyAccess: RequestHandler = (req: Request, res, _next) => {
    if (!req.user) {
        res.status(401).json({ error: "No or invalid authorization provided" });
        return;
    }
    _next();
};
