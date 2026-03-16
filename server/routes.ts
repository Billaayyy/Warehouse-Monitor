import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // ─── Runs ──────────────────────────────────────────────────────────────────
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
      const { selectedItemIds, ...runData } = req.body;
      const input = api.runs.create.input.parse(runData);
      const run = await storage.createRun(input);

      // Assign selected order items to this run
      if (Array.isArray(selectedItemIds) && selectedItemIds.length > 0) {
        await storage.assignItemsToRun(run.id, selectedItemIds as number[]);
      }

      res.status(201).json(run);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      throw err;
    }
  });

  // Single run by ID
  app.get("/api/runs/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const run = await storage.getRunById(id);
    if (!run) return res.status(404).json({ message: "Run not found" });
    res.json(run);
  });

  // Delete run
  app.delete("/api/runs/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const run = await storage.getRunById(id);
    if (!run) return res.status(404).json({ message: "Run not found" });
    await storage.deleteRun(id);
    res.status(204).send();
  });

  // ─── Orders ────────────────────────────────────────────────────────────────
  app.get(api.orders.queueStatus.path, async (req, res) => {
    const count = await storage.getPendingOrdersCount();
    res.json({ pendingCount: count });
  });

  app.get(api.orders.list.path, async (req, res) => {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
    const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;
    const allOrders = await storage.getAllOrders(limit, offset);
    res.json(allOrders);
  });

  app.post(api.orders.sync.path, async (req, res) => {
    const syncedCount = await storage.syncOrders();
    res.json({ message: "Sync successful", syncedCount });
  });

  // ─── Customer List (for Create Run) ───────────────────────────────────────
  // GET /api/orders/customers?storageType=DRY&part=1
  app.get("/api/orders/customers", async (req, res) => {
    const storageType = req.query.storageType as string | undefined;
    const part = req.query.part ? parseInt(req.query.part as string) : undefined;
    const customers = await storage.getCustomers(storageType, part);
    res.json(customers);
  });

  // GET /api/orders/customer-items?customer=NAME&storageType=DRY&part=1
  app.get("/api/orders/customer-items", async (req, res) => {
    const customerName = req.query.customer as string;
    if (!customerName) return res.status(400).json({ message: "customer param required" });
    const storageType = req.query.storageType as string | undefined;
    const part = req.query.part ? parseInt(req.query.part as string) : undefined;
    const items = await storage.getCustomerItems(customerName, storageType, part);
    res.json(items);
  });

  // ─── Staff – Pick Items ────────────────────────────────────────────────────
  app.get(api.staff.items.path, async (req, res) => {
    const storageType = req.query.storageType as string | undefined;
    const part = req.query.part ? parseInt(req.query.part as string) : undefined;
    const items = await storage.getOrderItems(storageType, part);
    res.json(items);
  });

  app.patch("/api/staff/items/:id/check", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { checked } = api.staff.checkItem.input.parse(req.body);
      const item = await storage.checkOrderItem(id, checked);
      if (!item) return res.status(404).json({ message: "Item not found" });
      res.json(item);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // ─── Staff – Sign Off ─────────────────────────────────────────────────────
  app.post("/api/staff/runs/:id/signoff", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { pickerName, checkerName, action } = api.staff.signoff.input.parse(req.body);

      const run = await storage.getRunById(id);
      if (!run) return res.status(404).json({ message: "Run not found" });

      const updates: Partial<typeof run> = { pickerName, checkerName };
      if (action === "start") {
        updates.startTime = new Date();
        updates.status = "active";
      } else if (action === "finish") {
        updates.finishTime = new Date();
        updates.status = "completed";
      }

      const updated = await storage.updateRun(id, updates);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // ─── Staff – Print View ───────────────────────────────────────────────────
  app.get("/api/staff/runs/:id/print", async (req, res) => {
    const id = parseInt(req.params.id);
    const run = await storage.getRunById(id);
    if (!run) return res.status(404).json({ message: "Run not found" });

    const items = await storage.getOrderItemsByRunId(id);

    // Group by customer
    const customerMap = new Map<string, typeof items>();
    for (const item of items) {
      if (!customerMap.has(item.customerName)) {
        customerMap.set(item.customerName, []);
      }
      customerMap.get(item.customerName)!.push(item);
    }

    const customers = Array.from(customerMap.entries()).map(([customerName, items]) => ({
      customerName,
      items,
    }));

    res.json({ run, customers });
  });

  // ─── Seed ─────────────────────────────────────────────────────────────────
  seedDatabase().catch(console.error);

  return httpServer;
}

async function seedDatabase() {
  const existingOrders = await storage.getAllOrders();
  if (existingOrders.length === 0) {
    await storage.syncOrders();
  }

  const itemCount = await storage.getOrderItemsCount();
  console.log(`Order items in DB: ${itemCount}`);
}
