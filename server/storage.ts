import { db } from "./db";
import {
  runs,
  orders,
  type Run,
  type InsertRun,
  type Order,
  type InsertOrder
} from "@shared/schema";
import { eq } from "drizzle-orm";

export interface IStorage {
  // Runs
  getTodayRuns(): Promise<Run[]>;
  getAllRuns(): Promise<Run[]>;
  createRun(run: InsertRun): Promise<Run>;
  
  // Orders
  getPendingOrdersCount(): Promise<number>;
  getAllOrders(): Promise<Order[]>;
  syncOrders(): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  async getTodayRuns(): Promise<Run[]> {
    // In a real app, this would filter by today's date.
    // For MVP, we'll return all runs that are 'planned' or 'active' as "today's runs"
    // Assuming simple retrieval for now
    return await db.select().from(runs);
  }

  async getAllRuns(): Promise<Run[]> {
    return await db.select().from(runs);
  }

  async createRun(run: InsertRun): Promise<Run> {
    const [newRun] = await db.insert(runs).values(run).returning();
    return newRun;
  }

  async getPendingOrdersCount(): Promise<number> {
    const pendingOrders = await db.select().from(orders).where(eq(orders.status, 'pending'));
    return pendingOrders.length;
  }

  async getAllOrders(): Promise<Order[]> {
    return await db.select().from(orders);
  }

  async syncOrders(): Promise<number> {
    // Mock syncing from Odoo by creating 3 new pending orders
    const newOrders: InsertOrder[] = [
      { orderNumber: `ODOO-${Math.floor(Math.random() * 10000)}`, status: 'pending' },
      { orderNumber: `ODOO-${Math.floor(Math.random() * 10000)}`, status: 'pending' },
      { orderNumber: `ODOO-${Math.floor(Math.random() * 10000)}`, status: 'pending' },
    ];
    
    await db.insert(orders).values(newOrders);
    return newOrders.length;
  }
}

export const storage = new DatabaseStorage();
