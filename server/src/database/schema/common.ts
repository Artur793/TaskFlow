// reusable component
import { serial, timestamp } from "drizzle-orm/pg-core";

// Standard Primary Key . serial type for value_id increasing
export const primaryId = (columnName: string = "id") =>
    serial(columnName).primaryKey();

// Standard timestamps
export const timestamps = {
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
};
