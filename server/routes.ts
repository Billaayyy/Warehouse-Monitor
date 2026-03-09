import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Runs
  app.get(api.runs.today.path, async (req, res) => {
    const todayRuns = await storage.getTodayRuns();
    res.json(todayRuns);
  });

  app.get(api.runs.list.path, async (req, res) => {
    const allRuns = await storage.getAllRuns();
    res.json(allRuns);
  });

  app.post(api.runs.create.path, async (req, res) => {
    try {
      const input = api.runs.create.input.parse(req.body);
      const run = await storage.createRun(input);
      res.status(201).json(run);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // Orders
  app.get(api.orders.queueStatus.path, async (req, res) => {
    const count = await storage.getPendingOrdersCount();
    res.json({ pendingCount: count });
  });

  app.get(api.orders.list.path, async (req, res) => {
    const allOrders = await storage.getAllOrders();
    res.json(allOrders);
  });

  app.post(api.orders.sync.path, async (req, res) => {
    const syncedCount = await storage.syncOrders();
    res.json({ message: 'Sync successful', syncedCount });
  });

  // Seed data function (called once on startup)
  seedDatabase().catch(console.error);

  return httpServer;
}

async function seedDatabase() {
  const existingRuns = await storage.getAllRuns();
  if (existingRuns.length === 0) {
    const today = new Date();
    await storage.createRun({
      date: today.toISOString(),
      area: "North Zone",
      truckType: "Chilled",
      pickerName: "John Doe",
      checkerName: "Alice Smith",
      status: "active"
    });
    await storage.createRun({
      date: today.toISOString(),
      area: "South Zone",
      truckType: "Dry",
      pickerName: "Bob Johnson",
      checkerName: "Charlie Brown",
      status: "planned"
    });
  }

  const existingOrders = await storage.getAllOrders();
  if (existingOrders.length === 0) {
    await storage.syncOrders(); // Creates 3 mock orders
  }
}
