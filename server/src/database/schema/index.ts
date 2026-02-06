//export all table and relations
import * as users from "./users.schema";
import * as projects from "./projects.schema";
import * as tasks from "./tasks.schema";
import * as taskAssignments from "./taskAssignments.schema";
import * as comments from "./comments.schema";
import * as projectMembers from "./projectMembers.schema";
import * as notifications from "./notifications.schema";
import * as userNotificationPreferences from "./userNotificationPreferences.schema";
import * as conversations from "./conversations.schema";
import * as conversationParticipants from "./conversationParticipants.schema";
import * as messages from "./messages.schema";

import * as files from "./files.schema";
export const databaseSchema = {
    ...users,
    ...projects,
    ...projectMembers,
    ...tasks,
    ...taskAssignments,
    ...comments,
    ...notifications,
    ...userNotificationPreferences,
    ...projectMembers,
    ...files,
    ...conversations,
    ...conversationParticipants,
    ...messages,
};
