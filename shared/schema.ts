import { pgTable, text, serial, timestamp, integer, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const runs = pgTable("runs", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  area: text("area").notNull(),
  truckType: text("truck_type").notNull(), // 'Chilled' | 'Dry'
  pickerName: text("picker_name").notNull(),
  checkerName: text("checker_name").notNull(),
  status: text("status").notNull().default('planned'), // 'planned' | 'active' | 'completed'
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull(),
  dateReceived: timestamp("date_received").defaultNow().notNull(),
  status: text("status").notNull().default('pending'), // 'pending' | 'allocated' | 'completed'
});

// Zod schemas
export const insertRunSchema = createInsertSchema(runs).omit({ id: true });
export const insertOrderSchema = createInsertSchema(orders).omit({ id: true, dateReceived: true });

// Types
export type Run = typeof runs.$inferSelect;
export type InsertRun = z.infer<typeof insertRunSchema>;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

export type QueueStatusResponse = {
  pendingCount: number;
};
