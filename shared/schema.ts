import { pgTable, text, serial, timestamp, integer, date, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const runs = pgTable("runs", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  // Auto-generated label e.g. "DRY Part 1"
  area: text("area").notNull().default(""),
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
  // From CSV: Num
  orderNum: text("order_num").notNull().default(""),
  // From CSV: Name
  customerName: text("customer_name").notNull(),
  // From CSV: Memo
  productName: text("product_name").notNull(),
  // From CSV: Qty
  quantity: integer("quantity").notNull().default(1),
  // From CSV: U_M
  unitOfMeasure: text("unit_of_measure").notNull().default(""),
  // From CSV: Storage (DRY, CHILLER, FROZEN, AC)
  storageType: text("storage_type").notNull().default("DRY"),
  // From CSV: Part
  part: integer("part").notNull().default(1),
  // From CSV: Check
  checked: boolean("checked").notNull().default(false),
  // From CSV: Lot_Number
  lotNumber: text("lot_number").notNull().default(""),
  // From CSV: Barcode
  barcode: text("barcode").notNull().default(""),
  // From CSV: Date
  itemDate: date("item_date"),
  // From CSV: Route
  route: text("route").notNull().default(""),
  // From CSV: Note
  note: text("note").notNull().default(""),
  // Linked order id (optional)
  orderId: integer("order_id"),
  // Assigned to a specific run
  runId: integer("run_id"),
  // Selected for delivery in this run
  selectedForRun: boolean("selected_for_run").notNull().default(false),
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
