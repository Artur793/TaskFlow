import { createInsertSchema, createSelectSchema, createUpdateSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "../database/schema/users.schema";

export const selectUserSchema = createSelectSchema(users);

// For registration: accepts plain password, not passwordHash
export const registerSchema = z.object({
    firstName: z.string().min(1, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
    email: z.email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    imageUrl: z.url("Invalid image URL").optional(),
    phoneNumber: z.string().optional(),
});

// For login
export const loginSchema = z.object({
    email: z.email("Invalid email address"),
    password: z.string().min(1, "Password is required"),
});

// For creating user in DB (with passwordHash)
export const createUserSchema = registerSchema
    .omit({ password: true })
    .extend({
        passwordHash: z.string(),
    });

export const updateUserSchema = createUpdateSchema(users, {
    firstName: (schema) => schema.min(1),
    lastName: (schema) => schema.min(1),
    imageUrl: (schema) => schema.optional(),
    phoneNumber: (schema) => schema.optional(),
});

// --------- TYPES ---------
export type DbUser = z.infer<typeof selectUserSchema>;
export type RegisterRequest = z.infer<typeof registerSchema>;
export type LoginRequest = z.infer<typeof loginSchema>;
export type CreateUser = z.infer<typeof createUserSchema>;
export type UpdateUser = z.infer<typeof updateUserSchema>;
