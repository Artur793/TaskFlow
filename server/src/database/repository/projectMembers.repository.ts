import { and, eq , sql} from "drizzle-orm";
import { projectMembers } from "../schema/projectMembers.schema";
import { users } from "../schema/users.schema";
import { tasks } from "../schema/tasks.schema";
import { taskAssignments} from "../schema/taskAssignments.schema";
import { Database } from "../db";

export class ProjectMemberRepository {
    constructor(private readonly db: Database) {}

    // User hinzufügen
    async addMember(projectId: number, userId: number) {
        const existing = await this.isMember(projectId, userId);
        if (existing) return existing;

        const [result] = await this.db
            .insert(projectMembers)
            .values({ projectId, userId })
            .returning();
        return result;
    }

    // User entfernen
    async removeMember(projectId: number, userId: number) {
        return this.db.transaction(async (tx) => {
            // 1. Alle Task-Zuweisungen dieses Users innerhalb dieses Projekts finden
            const projectTaskIds = tx
                .select({ id: tasks.id })
                .from(tasks)
                .where(eq(tasks.projectId, projectId));

            // 2. Diese Zuweisungen löschen
            await tx
                .delete(taskAssignments)
                .where(
                    and(
                        eq(taskAssignments.userId, userId),
                        sql`${taskAssignments.taskId} IN ${projectTaskIds}`
                    )
                );

            // 3. Den User aus dem Projekt-Mitglieder-Verzeichnis löschen
            await tx
                .delete(projectMembers)
                .where(
                    and(
                        eq(projectMembers.projectId, projectId),
                        eq(projectMembers.userId, userId)
                    )
                );
        });
    }

    // Prüfen ob User Mitglied ist
    async isMember(projectId: number, userId: number) {
        return this.db.query.projectMembers.findFirst({
            where: and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId)),
        });
    }

    // Mitglieder eines Projekts holen
    async getMembersByProjectId(projectId: number) {
        return this.db
            .select({
                userId: users.id,
                firstName: users.firstName,
                lastName: users.lastName,
                email: users.email,
                imageUrl: users.imageUrl,
                joinedAt: projectMembers.joinedAt,
                phoneNumber: users.phoneNumber,
            })
            .from(projectMembers)
            .innerJoin(users, eq(projectMembers.userId, users.id))
            .where(eq(projectMembers.projectId, projectId));
    }
}
