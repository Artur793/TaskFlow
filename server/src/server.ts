import * as http from "http";
import { App } from "./app";
import { EnvType } from "./config/env.config";

export class Server {
    constructor(
        private readonly app: App,
        private readonly env: EnvType,
    ) {}

    start = async () => {
        const server = this.app.expressApp.listen(this.env.PORT, () => {
            console.info(`Listening on port ${this.env.PORT}`);
        });
        this._handleUnexpectedErrors(server);
        this._handleSigterm(server);
    };

    private _handleExit = (server: http.Server) => {
        if (server) {
            server.close(() => {
                console.info("Server closed");
                process.exit(1);
            });
        } else {
            process.exit(1);
        }
    };

    private _handleUnexpectedErrors = (server: http.Server) => {
        const handler = (error: unknown) => {
            console.error(error);
            this._handleExit(server);
        };

        process.on("uncaughtException", handler);
        process.on("unhandledRejection", handler);
    };

    private _handleSigterm = (server: http.Server) => {
        process.on("SIGTERM", () => {
            console.info("SIGTERM received");
            if (server) {
                server.close();
            }
        });
    };
}
