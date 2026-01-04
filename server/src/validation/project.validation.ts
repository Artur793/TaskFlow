import {createInsertSchema, createSelectSchema} from "drizzle-zod"
import type { InferInsertModel } from "drizzle-orm";
import {Infer, z} from "zod"
import {projects} from "../database/schema/projects.schema";

export const selectProjectSchema = createSelectSchema(projects);
// creates a zod schema that matches the shape of rows returned when selecting from "projects"
// useful for validating data coming out of the database
// more useful for generating Typescript type with z.infer instead of writing interfaces

export const createProjectSchema = createInsertSchema(projects, {
    title: z.string().min(1, "Title should not be empty"),
    // Drizzle expects a string for DATE columns → validate as string . error occurred with coerce date
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD"),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD"),
    createdByUserId: z.number().int().positive().optional(),
})
    .refine((data)=>data.dueDate >= data.startDate,{
        message:"dueDate should not be before startDate",
        path: ["dueDate"], // Error will be attached to the "dueDate" field
    });

export const updateProjectSchema = createInsertSchema(projects, {
    // similar to create schema, but fields are optional
    title: z.string().min(1).optional(),
    startDate: z.string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD")
        .optional(),
    dueDate: z.string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD")
        .optional(),
    description: z.string().optional(),
})
    .refine(
        (data)=>
            //only validate if both dates are provided
            !data.startDate||!data.dueDate || data.dueDate >= data.startDate,
        {
            message:"dueDate should not be before endDate",
            path: ["dueDate"],
        }
    )

export type DbProject = z.infer<typeof selectProjectSchema>
// typescript type representing a row selected from Projects
export type CreateProject = z.infer<typeof createProjectSchema>
// typescript type representing a valid input for creating a project
export type UpdateProject = z.infer<typeof updateProjectSchema>
// typescript representing a valid input for updating a project
export type dbCreateProject = InferInsertModel<typeof projects>
