import dotenv from "dotenv";
import { DI, initializeDependencyInjection } from "./dependency-injection";
import { db } from "./database/db";
import { sql } from "drizzle-orm";

dotenv.config();

initializeDependencyInjection();

DI.app.expressApp.get("/test-db", async (_req, res) => {
    try {
        const result = await db.execute(sql`SELECT NOW()`);
        res.json({ dbTime: result.rows[0].now });
    } catch (e) {
        console.error("error while db-Query", e);
        res.status(500).send("db-Query Error");
    }
});

try {
    DI.server.start();
} catch (error) {
    console.error("Failed to start the server:", error);
    process.exit(1);
}
