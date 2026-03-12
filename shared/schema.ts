import { pgTable, text, serial, timestamp, integer, date, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const runs = pgTable("runs", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  area: text("area").notNull(),
  truckType: text("truck_type").notNull(),
  part: integer("part").notNull().default(1),
  pickerName: text("picker_name").notNull().default(""),
  checkerName: text("checker_name").notNull().default(""),
  status: text("status").notNull().default("planned"),
  startTime: timestamp("start_time"),
  finishTime: timestamp("finish_time"),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull(),
  dateReceived: timestamp("date_received").defaultNow().notNull(),
  status: text("status").notNull().default("pending"),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull(),
  customerName: text("customer_name").notNull(),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull().default(1),
  storageType: text("storage_type").notNull().default("Dry"),
  part: integer("part").notNull().default(1),
  checked: boolean("checked").notNull().default(false),
});

export const insertRunSchema = createInsertSchema(runs).omit({ id: true });
export const insertOrderSchema = createInsertSchema(orders).omit({ id: true, dateReceived: true });
export const insertOrderItemSchema = createInsertSchema(orderItems).omit({ id: true });

export type Run = typeof runs.$inferSelect;
export type InsertRun = z.infer<typeof insertRunSchema>;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;
