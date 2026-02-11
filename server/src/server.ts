import * as http from "http";
import { Server as SocketIOServer, Socket } from "socket.io";
import { App } from "./app";
import { EnvType } from "./config/env.config";
import { DI } from "./dependency-injection";

export class Server {
    public io: SocketIOServer | undefined;

    constructor(
        private readonly app: App,
        private readonly env: EnvType,
    ) {}

    start = async () => {
        // 1. HTTP Server aus der Express App erstellen
        const httpServer = http.createServer(this.app.expressApp);

        // 2. Socket.io initialisieren
        this.io = new SocketIOServer(httpServer, {
            cors: {
                origin: "http://localhost:5173", 
                methods: ["GET", "POST"],
            },
        });

        // 3. Socket Event Handling starten
        this.initializeSocketEvents();

        // 4. Server starten (Achte auf httpServer.listen statt app.listen!)
        httpServer.listen(this.env.PORT, () => {
            console.info(`Listening on port ${this.env.PORT}`);
        });

        this._handleUnexpectedErrors(httpServer);
        this._handleSigterm(httpServer);
    };

    private initializeSocketEvents() {
        if (!this.io) return;

        this.io.on("connection", (socket: Socket) => {
            console.log(`Socket connected: ${socket.id}`);

            // Raum beitreten
            socket.on("join_conversation", (conversationId) => {
                const roomName = `conversation_${conversationId}`;
                socket.join(roomName);
                console.log(`Socket ${socket.id} joined ${roomName}`);
            });

            // Nachricht senden
            socket.on("send_message", async (data) => {
                try {
                    console.log("Nachricht empfangen:", data);
                    
                    // 1. Nachricht in der DB speichern
                    const savedMessage = await DI.repositories.message.createMessage(data.userId, {
                        content: data.content,
                        conversationId: data.conversationId,
                    });

                    // 2. Nachricht an alle Teilnehmer der Konversation senden
                    this.io?.to(`conversation_${data.conversationId}`).emit("receive_message", savedMessage);
                    
                } catch (error) {
                    console.error("Fehler beim Senden der Nachricht:", error);
                    socket.emit("error", { message: "Nachricht konnte nicht gesendet werden." });
                }
            });
            //task-raum beitreten (wenn user eine Task-seite öffnet)
            socket.on("join_task", (taskId: number) => {
                const roomName = `task_${taskId}`;
                socket.join(roomName);
                console.log(`Socket ${socket.id} joined ${roomName}`);
            });

            // Task-Raum  verlassen
            socket.on("leave_task", (taskId: number) => {
                const roomName = `task_${taskId}`;
                socket.leave(roomName);
                console.log(`Socket ${socket.id} left ${roomName}`);
            })

            // Disconnect
            socket.on("disconnect", () => {
                console.log(`Socket disconnected: ${socket.id}`);
            });
        });
    }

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
