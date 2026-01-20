import { JwtToken } from "../utils/jwt";
import { DbUser } from "../validation/user.validation";

declare global {
    namespace Express {
        interface Request {
            user?: DbUser;
            token?: JwtToken;
        }
    }
}

export {};
