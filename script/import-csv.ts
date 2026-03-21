import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { orderItems, orders } from "../shared/schema";
import fs from "fs";
import path from "path";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set");
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (line[i] === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += line[i];
    }
  }
  result.push(current);
  return result;
}

async function main() {
  const csvPath = path.join(process.cwd(), "attached_assets/export_1773309109056.csv");
  const content = fs.readFileSync(csvPath, "utf8");
  const lines = content.split("\n");

  const headers = parseCSVLine(lines[0]);
  console.log("Headers:", headers.join(", "));

  // Clear existing order_items and orders
  console.log("Clearing existing order items and orders...");
  await db.delete(orderItems);
  await db.delete(orders);

  // Collect unique order numbers
  const orderNums = new Map<string, number>();
  const parsedRows: {
    orderNum: string;
    customerName: string;
    productName: string;
    quantity: number;
    unitOfMeasure: string;
    storageType: string;
    part: number;
    checked: boolean;
    lotNumber: string;
    barcode: string;
    itemDate: string | null;
    route: string;
    note: string;
  }[] = [];

  let skipped = 0;
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const row = parseCSVLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => (obj[h] = row[idx] ?? ""));

    const orderNum = obj["Num"]?.trim() || "";
    const customerName = obj["Name"]?.trim() || "";
    const productName = obj["Memo"]?.trim() || "";
    const qtyStr = obj["Qty"]?.trim() || "0";
    const storageType = obj["Storage"]?.trim() || "DRY";
    const partStr = obj["Part"]?.trim() || "1";
    const checkStr = obj["Check"]?.trim() || "";
    const lotNumber = obj["Lot_Number"]?.trim() || "";
    const barcode = obj["Barcode"]?.trim() || "";
    const dateStr = obj["Date"]?.trim() || "";
    const route = obj["Route"]?.trim() || "";
    const note = obj["Note"]?.trim() || "";
    const unitOfMeasure = obj["U_M"]?.trim() || "";

    if (!orderNum || !customerName) {
      skipped++;
      continue;
    }

    if (!orderNums.has(orderNum)) {
      orderNums.set(orderNum, orderNums.size + 1);
    }

    const qty = Math.round(parseFloat(qtyStr)) || 1;
    const part = parseInt(partStr) || 1;
    const checked = checkStr === "1" || checkStr.toLowerCase() === "true";
    const itemDate = dateStr ? dateStr : null;

    parsedRows.push({
      orderNum,
      customerName,
      productName,
      quantity: qty,
      unitOfMeasure,
      storageType: storageType || "DRY",
      part,
      checked,
      lotNumber,
      barcode,
      itemDate,
      route,
      note,
    });
  }

  console.log(`Parsed ${parsedRows.length} rows, skipped ${skipped}`);
  console.log(`Unique order numbers: ${orderNums.size}`);

  // Insert orders first
  console.log("Inserting orders...");
  const orderInserts = Array.from(orderNums.entries()).map(([num]) => ({
    orderNumber: num,
    status: "pending" as const,
  }));

  // Insert in batches of 100
  const orderBatch = 100;
  const insertedOrders: { id: number; orderNumber: string }[] = [];
  for (let i = 0; i < orderInserts.length; i += orderBatch) {
    const batch = orderInserts.slice(i, i + orderBatch);
    const result = await db.insert(orders).values(batch).returning({ id: orders.id, orderNumber: orders.orderNumber });
    insertedOrders.push(...result);
  }

  const orderNumToId = new Map(insertedOrders.map((o) => [o.orderNumber, o.id]));
  console.log(`Inserted ${insertedOrders.length} orders`);

  // Insert order items in batches of 200
  console.log("Inserting order items...");
  const batchSize = 200;
  let inserted = 0;

  for (let i = 0; i < parsedRows.length; i += batchSize) {
    const batch = parsedRows.slice(i, i + batchSize).map((r) => ({
      orderNum: r.orderNum,
      customerName: r.customerName,
      productName: r.productName,
      quantity: r.quantity,
      unitOfMeasure: r.unitOfMeasure,
      storageType: r.storageType,
      part: r.part,
      checked: r.checked,
      lotNumber: r.lotNumber,
      barcode: r.barcode,
      itemDate: r.itemDate,
      route: r.route,
      note: r.note,
      orderId: orderNumToId.get(r.orderNum) ?? null,
    }));

    await db.insert(orderItems).values(batch);
    inserted += batch.length;
    process.stdout.write(`\rInserted ${inserted}/${parsedRows.length} items...`);
  }

  console.log(`\nDone! Imported ${inserted} order items from ${orderNums.size} orders.`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
