//export all table and relations
import * as users from "./users.schema";
import * as projects from "./projects.schema";
import * as tasks from "./tasks.schema";
import * as taskAssignments from "./taskAssignments.schema";
import * as comments from "./comments.schema";
export const databaseSchema = {
    ...users,
    ...projects,
    ...tasks,
    ...taskAssignments,
    ...comments,
}