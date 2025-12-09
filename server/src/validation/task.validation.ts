import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { tasks} from "../database/schema/tasks.schema";

export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export const PRIORITIES = ["low", "medium", "high"] as const;

// ------------------------------
// SELECT
// ------------------------------
export const selectTaskSchema = createSelectSchema(tasks);

// ------------------------------
// CREATE
// ------------------------------
export const createTaskSchema = createInsertSchema(tasks, {
    title: z.string().min(1, "Title should not be empty"),
    priority: z.enum(PRIORITIES),
    // Drizzle expects a string for DATE columns → validate as string . error occurred with coerce date
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD"),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD"),
    description: z.string().optional()
})
    .refine((data) => data.dueDate >= data.startDate, {
        message: "dueDate should not be before startDate",
        path: ["dueDate"],
    });

// ------------------------------
// UPDATE
// ------------------------------
export const updateTaskSchema = createInsertSchema(tasks, {
    title: z.string().min(1).optional(),
    status: z.enum(TASK_STATUSES).optional(),
    priority: z.enum(PRIORITIES).optional(),
    startDate: z.string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD")
        .optional(),
    dueDate: z.string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD")
        .optional(),
    description: z.string().optional(),
})
    .refine(
        (data) =>
            !data.startDate ||
            !data.dueDate ||
            data.dueDate >= data.startDate,
        {
            message: "dueDate should not be before startDate",
            path: ["dueDate"],
        }
    );

// ------------------------------
// TYPES
// ------------------------------
export type DbTask = z.infer<typeof selectTaskSchema>;
export type CreateTask = z.infer<typeof createTaskSchema>;
export type UpdateTask = z.infer<typeof updateTaskSchema>;
