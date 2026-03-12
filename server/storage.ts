import { db } from "./db";
import {
  runs,
  orders,
  orderItems,
  type Run,
  type InsertRun,
  type Order,
  type InsertOrder,
  type OrderItem,
  type InsertOrderItem,
} from "@shared/schema";
import { eq, and } from "drizzle-orm";

export interface IStorage {
  getTodayRuns(): Promise<Run[]>;
  getAllRuns(): Promise<Run[]>;
  getRunById(id: number): Promise<Run | undefined>;
  createRun(run: InsertRun): Promise<Run>;
  updateRun(id: number, updates: Partial<Run>): Promise<Run>;

  getPendingOrdersCount(): Promise<number>;
  getAllOrders(): Promise<Order[]>;
  syncOrders(): Promise<number>;

  getOrderItems(storageType?: string, part?: number): Promise<OrderItem[]>;
  getOrderItemsByRunId(runId: number): Promise<OrderItem[]>;
  checkOrderItem(id: number, checked: boolean): Promise<OrderItem>;
  seedOrderItems(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getTodayRuns(): Promise<Run[]> {
    return await db.select().from(runs);
  }

  async getAllRuns(): Promise<Run[]> {
    return await db.select().from(runs);
  }

  async getRunById(id: number): Promise<Run | undefined> {
    const [run] = await db.select().from(runs).where(eq(runs.id, id));
    return run;
  }

  async createRun(run: InsertRun): Promise<Run> {
    const [newRun] = await db.insert(runs).values(run).returning();
    return newRun;
  }

  async updateRun(id: number, updates: Partial<Run>): Promise<Run> {
    const [updated] = await db.update(runs).set(updates).where(eq(runs.id, id)).returning();
    return updated;
  }

  async getPendingOrdersCount(): Promise<number> {
    const pendingOrders = await db.select().from(orders).where(eq(orders.status, "pending"));
    return pendingOrders.length;
  }

  async getAllOrders(): Promise<Order[]> {
    return await db.select().from(orders);
  }

  async syncOrders(): Promise<number> {
    const newOrders: InsertOrder[] = [
      { orderNumber: `ODOO-${Math.floor(Math.random() * 10000)}`, status: "pending" },
      { orderNumber: `ODOO-${Math.floor(Math.random() * 10000)}`, status: "pending" },
      { orderNumber: `ODOO-${Math.floor(Math.random() * 10000)}`, status: "pending" },
    ];
    await db.insert(orders).values(newOrders);
    return newOrders.length;
  }

  async getOrderItems(storageType?: string, part?: number): Promise<OrderItem[]> {
    let query = db.select().from(orderItems);
    const conditions = [];
    if (storageType) conditions.push(eq(orderItems.storageType, storageType));
    if (part !== undefined) conditions.push(eq(orderItems.part, part));
    if (conditions.length > 0) {
      return await db.select().from(orderItems).where(and(...conditions));
    }
    return await db.select().from(orderItems);
  }

  async getOrderItemsByRunId(runId: number): Promise<OrderItem[]> {
    const run = await this.getRunById(runId);
    if (!run) return [];
    return await db.select().from(orderItems).where(
      and(eq(orderItems.storageType, run.truckType), eq(orderItems.part, run.part))
    );
  }

  async checkOrderItem(id: number, checked: boolean): Promise<OrderItem> {
    const [updated] = await db
      .update(orderItems)
      .set({ checked })
      .where(eq(orderItems.id, id))
      .returning();
    return updated;
  }

  async seedOrderItems(): Promise<void> {
    const existing = await db.select().from(orderItems);
    if (existing.length > 0) return;

    const items: InsertOrderItem[] = [
      { orderId: 1, customerName: "PT Maju Jaya", productName: "Susu UHT 1L", quantity: 24, storageType: "Chilled", part: 1, checked: false },
      { orderId: 1, customerName: "PT Maju Jaya", productName: "Keju Slice 200g", quantity: 12, storageType: "Chilled", part: 1, checked: false },
      { orderId: 1, customerName: "PT Maju Jaya", productName: "Yogurt Stroberi 500g", quantity: 8, storageType: "Chilled", part: 1, checked: false },
      { orderId: 2, customerName: "UD Sinar Terang", productName: "Minyak Goreng 2L", quantity: 48, storageType: "Dry", part: 1, checked: false },
      { orderId: 2, customerName: "UD Sinar Terang", productName: "Tepung Terigu 5kg", quantity: 20, storageType: "Dry", part: 1, checked: false },
      { orderId: 2, customerName: "UD Sinar Terang", productName: "Gula Pasir 1kg", quantity: 36, storageType: "Dry", part: 1, checked: false },
      { orderId: 3, customerName: "CV Berkah Abadi", productName: "Mentega 250g", quantity: 30, storageType: "Chilled", part: 1, checked: false },
      { orderId: 3, customerName: "CV Berkah Abadi", productName: "Krim Segar 500ml", quantity: 15, storageType: "Chilled", part: 1, checked: false },
      { orderId: 4, customerName: "Toko Sejahtera", productName: "Beras Premium 5kg", quantity: 40, storageType: "Dry", part: 2, checked: false },
      { orderId: 4, customerName: "Toko Sejahtera", productName: "Mie Instan (karton)", quantity: 10, storageType: "Dry", part: 2, checked: false },
      { orderId: 4, customerName: "Toko Sejahtera", productName: "Kecap Manis 600ml", quantity: 24, storageType: "Dry", part: 2, checked: false },
      { orderId: 5, customerName: "Restoran Bunda", productName: "Daging Sapi 1kg", quantity: 10, storageType: "Chilled", part: 2, checked: false },
      { orderId: 5, customerName: "Restoran Bunda", productName: "Ayam Fillet 500g", quantity: 20, storageType: "Chilled", part: 2, checked: false },
    ];

    await db.insert(orderItems).values(items);
  }
}

export const storage = new DatabaseStorage();
