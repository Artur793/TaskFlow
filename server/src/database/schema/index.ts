//export all table and relations
import * as users from "./users.schema";
import * as projects from "./projects.schema";
import * as tasks from "./tasks.schema";
import * as taskAssignments from "./taskAssignments.schema";
import * as comments from "./comments.schema";
import * as projectMembers from "./projectMembers.schema";
import * as files from "./files.schema";
export const databaseSchema = {
    ...users,
    ...projects,
    ...projectMembers,
    ...tasks,
    ...taskAssignments,
    ...comments,
    ...projectMembers,
    ...files
}