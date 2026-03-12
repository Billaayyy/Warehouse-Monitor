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
} from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";

export interface IStorage {
  getTodayRuns(): Promise<Run[]>;
  getAllRuns(): Promise<Run[]>;
  getRunById(id: number): Promise<Run | undefined>;
  createRun(run: InsertRun): Promise<Run>;
  updateRun(id: number, updates: Partial<Run>): Promise<Run>;
  deleteRun(id: number): Promise<void>;

  getPendingOrdersCount(): Promise<number>;
  getAllOrders(limit?: number, offset?: number): Promise<Order[]>;
  syncOrders(): Promise<number>;

  getOrderItems(storageType?: string, part?: number): Promise<OrderItem[]>;
  getOrderItemsByRunId(runId: number): Promise<OrderItem[]>;
  checkOrderItem(id: number, checked: boolean): Promise<OrderItem>;
  getOrderItemsCount(): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  async getTodayRuns(): Promise<Run[]> {
    const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
    return await db.select().from(runs).where(eq(runs.date, today));
  }

  async getAllRuns(): Promise<Run[]> {
    return await db.select().from(runs).orderBy(runs.date);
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
    const [updated] = await db
      .update(runs)
      .set(updates)
      .where(eq(runs.id, id))
      .returning();
    return updated;
  }

  async deleteRun(id: number): Promise<void> {
    await db.delete(runs).where(eq(runs.id, id));
  }

  async getPendingOrdersCount(): Promise<number> {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(orders)
      .where(eq(orders.status, "pending"));
    return Number(count);
  }

  async getAllOrders(limit = 100, offset = 0): Promise<Order[]> {
    return await db.select().from(orders).limit(limit).offset(offset);
  }

  async syncOrders(): Promise<number> {
    return 0;
  }

  async getOrderItems(storageType?: string, part?: number): Promise<OrderItem[]> {
    const conditions = [];
    if (storageType) conditions.push(eq(orderItems.storageType, storageType));
    if (part !== undefined) conditions.push(eq(orderItems.part, part));
    if (conditions.length > 0) {
      return await db.select().from(orderItems).where(and(...conditions));
    }
    return await db.select().from(orderItems).limit(500);
  }

  async getOrderItemsByRunId(runId: number): Promise<OrderItem[]> {
    const run = await this.getRunById(runId);
    if (!run) return [];
    return await db
      .select()
      .from(orderItems)
      .where(
        and(
          eq(orderItems.storageType, run.truckType),
          eq(orderItems.part, run.part)
        )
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

  async getOrderItemsCount(): Promise<number> {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(orderItems);
    return Number(count);
  }
}

export const storage = new DatabaseStorage();
