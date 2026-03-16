import { db } from "./db";
import {
  runs,
  orders,
  orderItems,
  type Run,
  type InsertRun,
  type Order,
  type OrderItem,
} from "@shared/schema";
import { eq, and, sql, isNull, inArray } from "drizzle-orm";

export interface CustomerSummary {
  customerName: string;
  itemCount: number;
  orderNums: string[];
}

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

  // Customer list for Create Run
  getCustomers(storageType?: string, part?: number): Promise<CustomerSummary[]>;
  // Items for a specific customer (filtered by storage + part)
  getCustomerItems(customerName: string, storageType?: string, part?: number): Promise<OrderItem[]>;

  getOrderItems(storageType?: string, part?: number): Promise<OrderItem[]>;
  getOrderItemsByRunId(runId: number): Promise<OrderItem[]>;
  checkOrderItem(id: number, checked: boolean): Promise<OrderItem>;
  getOrderItemsCount(): Promise<number>;

  // Assign selected items to a run
  assignItemsToRun(runId: number, itemIds: number[]): Promise<void>;
  // Clear items from a run
  clearRunItems(runId: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getTodayRuns(): Promise<Run[]> {
    const today = new Date().toISOString().split("T")[0];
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
    // Clear items assigned to this run first
    await this.clearRunItems(id);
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

  async getCustomers(storageType?: string, part?: number): Promise<CustomerSummary[]> {
    const conditions = [];
    if (storageType) conditions.push(eq(orderItems.storageType, storageType));
    if (part !== undefined) conditions.push(eq(orderItems.part, part));

    let query: typeof orderItems.$inferSelect[] = [];
    if (conditions.length > 0) {
      query = await db.select().from(orderItems).where(and(...conditions));
    } else {
      query = await db.select().from(orderItems).limit(5000);
    }

    // Group by customer
    const customerMap = new Map<string, { itemCount: number; orderNums: Set<string> }>();
    for (const item of query) {
      if (!customerMap.has(item.customerName)) {
        customerMap.set(item.customerName, { itemCount: 0, orderNums: new Set() });
      }
      const c = customerMap.get(item.customerName)!;
      c.itemCount++;
      if (item.orderNum) c.orderNums.add(item.orderNum);
    }

    return Array.from(customerMap.entries())
      .map(([customerName, data]) => ({
        customerName,
        itemCount: data.itemCount,
        orderNums: Array.from(data.orderNums),
      }))
      .sort((a, b) => a.customerName.localeCompare(b.customerName));
  }

  async getCustomerItems(customerName: string, storageType?: string, part?: number): Promise<OrderItem[]> {
    const conditions = [eq(orderItems.customerName, customerName)];
    if (storageType) conditions.push(eq(orderItems.storageType, storageType));
    if (part !== undefined) conditions.push(eq(orderItems.part, part));
    return await db.select().from(orderItems).where(and(...conditions));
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
    return await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.runId, runId));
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

  async assignItemsToRun(runId: number, itemIds: number[]): Promise<void> {
    if (itemIds.length === 0) return;
    await db
      .update(orderItems)
      .set({ runId, selectedForRun: true })
      .where(inArray(orderItems.id, itemIds));
  }

  async clearRunItems(runId: number): Promise<void> {
    await db
      .update(orderItems)
      .set({ runId: null, selectedForRun: false })
      .where(eq(orderItems.runId, runId));
  }
}

export const storage = new DatabaseStorage();
