import { NextFunction, Request, RequestHandler, Response } from "express";
import { DI } from "../dependency-injection";

export const prepareAuthentication = async (req: Request, _res: Response, next: NextFunction) => {
    const authHeader = req.get("Authorization");

    if (authHeader) {
        try {
            // Extract token from "Bearer <token>" format
            const tokenParts = authHeader.split(" ");
            const scheme = tokenParts[0];
            const token = tokenParts[1];

            if (scheme !== "Bearer" || !token) {
                throw new Error("Invalid authorization header format");
            }

            const decodedToken = DI.utils.jwt.verifyToken(token);
            const user = await DI.repositories.user.getUserById(decodedToken.id);

            if (!user) {
                throw new Error("User not found");
            }

            req.user = user;
            req.token = decodedToken;
        } catch (err) {
            console.error("Auth error:", err);
        }
    }

    next();
};

export const verifyAccess: RequestHandler = (req: Request, res, _next) => {
    if (!req.user) {
        return res.status(401).json({ error: "No or invalid authorization provided" });
    }
    _next();
};
