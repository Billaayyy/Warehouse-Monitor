# Warehouse Supervisor & Staff Dashboard

A fullstack web application for managing warehouse delivery runs. Built for supervisors who plan daily picking runs and warehouse staff who execute them.

---

## What This App Does

The warehouse receives customer orders (imported from a CSV export). Each day, the supervisor:
1. Reviews the pending order queue
2. Creates one or more "runs" — grouping items by storage type and truck part
3. Assigns specific order items to each run

Warehouse staff then:
1. Open the staff pick screen to see their assigned items
2. Check off items as they pick them from shelves
3. Sign off (start / finish) to record timestamps and names
4. Print a summary sheet per customer for the truck

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React + TypeScript + Vite |
| Routing | Wouter |
| State / Data Fetching | TanStack Query (React Query v5) |
| Forms | React Hook Form + Zod |
| UI Components | shadcn/ui + Tailwind CSS |
| Backend | Express.js (TypeScript, tsx) |
| Database | PostgreSQL via Drizzle ORM |
| Schema Validation | Zod + drizzle-zod |
| Environment | dotenv |

---

## Project Structure

```
.
├── client/                    # Frontend (React/Vite)
│   └── src/
│       ├── App.tsx            # Root app, routing
│       ├── pages/             # All page components
│       │   ├── dashboard.tsx       # Supervisor: today's runs + queue
│       │   ├── order-queue.tsx     # Supervisor: full pending orders list
│       │   ├── create-run.tsx      # Supervisor: create a new delivery run
│       │   ├── staff-pick.tsx      # Staff: pick items (check off)
│       │   ├── staff-signoff.tsx   # Staff: sign off start/finish
│       │   └── staff-print.tsx     # Staff: printable delivery sheet
│       ├── components/
│       │   ├── layout/        # App shell (sidebar, top nav)
│       │   └── ui/            # shadcn component library
│       └── lib/
│           ├── queryClient.ts # TanStack Query client config
│           └── role-context.tsx  # Supervisor / Staff role toggle
│
├── server/                    # Backend (Express)
│   ├── index.ts               # Entry point, dotenv + Express setup
│   ├── routes.ts              # All API route handlers
│   ├── storage.ts             # Data access layer (IStorage interface)
│   └── db.ts                  # Drizzle + pg pool connection
│
├── shared/                    # Shared between client and server
│   ├── schema.ts              # Drizzle table definitions + Zod types
│   └── routes.ts              # Typed API route paths & input schemas
│
├── script/
│   ├── import-csv.ts          # One-time CSV data importer
│   └── build.ts               # Production build script
│
├── attached_assets/
│   └── export_*.csv           # Source CSV file with order data
│
├── drizzle.config.ts          # Drizzle Kit config (db:push)
├── .env.example               # Environment variable template
└── .gitignore
```

---

## Database Schema

Three tables:

### `runs`
Represents a single picking run (one truck section, one day).

| Column | Type | Description |
|---|---|---|
| `id` | serial PK | Auto-increment |
| `date` | date | The delivery date |
| `area` | text | Auto-label, e.g. "DRY Part 1" |
| `truck_type` | text | `DRY`, `CHILLER`, `FROZEN`, or `AC` |
| `part` | integer | Truck section number (1–6) |
| `picker_name` | text | Staff member who picks items |
| `checker_name` | text | Staff member who verifies |
| `status` | text | `planned` → `active` → `completed` |
| `start_time` | timestamp | When picking started |
| `finish_time` | timestamp | When picking finished |

### `orders`
One row per unique SO (Sales Order) number.

| Column | Type | Description |
|---|---|---|
| `id` | serial PK | |
| `order_number` | text | e.g. `SO/SFC/26/02/53640` |
| `date_received` | timestamp | When imported |
| `status` | text | `pending` or `completed` |

### `order_items`
One row per product line in the CSV. This is the main working table.

| Column | Type | Description |
|---|---|---|
| `id` | serial PK | |
| `order_num` | text | SO number from CSV |
| `customer_name` | text | Customer display name |
| `product_name` | text | Product description (from Memo) |
| `quantity` | integer | Number of units |
| `unit_of_measure` | text | e.g. "Units", "Carton" |
| `storage_type` | text | `DRY`, `CHILLER`, `FROZEN`, or `AC` |
| `part` | integer | Truck part (1–6) |
| `checked` | boolean | Ticked by staff during picking |
| `lot_number` | text | Product lot/batch number |
| `barcode` | text | Product barcode |
| `item_date` | date | Order date from CSV |
| `route` | text | Delivery route |
| `note` | text | Extra notes |
| `order_id` | integer | FK → orders.id |
| `run_id` | integer | FK → runs.id (assigned run) |
| `selected_for_run` | boolean | Whether included in a run |

---

## Pages & Screens

### Supervisor Views

#### `/` — Dashboard
- Shows today's runs (date = today) with their status badge
- Shows total pending orders count
- Buttons to create a new run or view the order queue

#### `/orders` — Order Queue
- Paginated list of all pending orders from the database
- Shows order number and date received
- Used to review what needs to be dispatched

#### `/runs/create` — Create Run
Two-step form:
1. **Step 1 — Config**: Date, Storage Type (DRY/CHILLER/FROZEN/AC), Part number (1–6), Picker name, Checker name
2. **Step 2 — Select Items**: Searchable list of customers filtered by the chosen storage type and part. Each customer row is expandable to show their individual product lines. Checkboxes let you include/exclude specific items. Clicking the customer checkbox auto-selects all their items.

On submit, the run is created and the selected order item IDs are assigned to it.

---

### Staff Views

All staff labels are in Indonesian (the intended audience).

#### `/staff/pick` — Pick Screen (Layar Pilih)
- Filterable by storage type and part
- Shows all items assigned to active runs
- Staff taps/clicks an item row to toggle `checked` status
- Checked items turn green and move to the bottom
- Progress bar shows how many items are done

#### `/staff/signoff` — Sign Off (Tanda Tangan)
- Lists today's active runs
- Staff enters picker name and checker name
- Two actions: **Mulai** (Start) sets `startTime` and status → `active`; **Selesai** (Finish) sets `finishTime` and status → `completed`
- Can also navigate directly to `/staff/signoff/:runId`

#### `/staff/print` — Print View (Cetak)
- Loads a run and all its assigned items
- Groups items by customer name
- Shows quantities, product names, lot numbers
- Browser-printable layout (Tailwind print: classes)
- Direct URL: `/staff/print/:runId`

---

## API Endpoints

### Runs
| Method | Path | Description |
|---|---|---|
| GET | `/api/runs/today` | All runs for today's date |
| GET | `/api/runs` | All runs (all dates) |
| POST | `/api/runs` | Create a run + assign item IDs |
| GET | `/api/runs/:id` | Single run by ID |
| DELETE | `/api/runs/:id` | Delete a run |

### Orders
| Method | Path | Description |
|---|---|---|
| GET | `/api/orders/queue-status` | `{ pendingCount: number }` |
| GET | `/api/orders` | Paginated list (`?limit=&offset=`) |
| POST | `/api/orders/sync` | Internal: sync order records |
| GET | `/api/orders/customers` | Customer list (`?storageType=&part=`) |
| GET | `/api/orders/customer-items` | Items for one customer (`?customer=&storageType=&part=`) |

### Staff
| Method | Path | Description |
|---|---|---|
| GET | `/api/staff/items` | Picking list (`?storageType=&part=`) |
| PATCH | `/api/staff/items/:id/check` | Toggle item checked state |
| POST | `/api/staff/runs/:id/signoff` | Start or finish a run |
| GET | `/api/staff/runs/:id/print` | Print data for a run |

---

## Storage Types

Items are grouped into four cold-chain categories. The values must match exactly:

| Code | Meaning |
|---|---|
| `DRY` | Ambient / dry goods |
| `CHILLER` | Refrigerated (2–8°C) |
| `FROZEN` | Frozen (-18°C) |
| `AC` | Air-conditioned |

---

## Local Development Setup

### Prerequisites
- Node.js 18+
- PostgreSQL (local installation)

### Steps

```bash
# 1. Clone / download the project
git clone <your-repo-url>
cd <project-folder>

# 2. Install dependencies
npm install

# 3. Create local environment file
cp .env.example .env
# Edit .env — set DATABASE_URL to your local PostgreSQL connection:
# DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/warehouse_db

# 4. Create the local database (if it doesn't exist)
createdb warehouse_db

# 5. Push the schema to the database (creates all tables)
npm run db:push

# 6. Import order data from CSV (run once)
npx tsx script/import-csv.ts

# 7. Start the development server
npm run dev
```

The app will be running at **http://localhost:5000**.

### Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `PORT` | No | Server port (default: 5000) |

See `.env.example` for the full template.

---

## npm Scripts

| Script | Command | Description |
|---|---|---|
| `npm run dev` | `tsx server/index.ts` | Start dev server (backend + Vite frontend) |
| `npm run build` | `tsx script/build.ts` | Build for production |
| `npm start` | `node dist/index.cjs` | Run the production build |
| `npm run db:push` | `drizzle-kit push` | Sync schema changes to the database |
| `npm run check` | `tsc` | TypeScript type check |

---

## CSV Import

The source data comes from an ERP export (`attached_assets/export_*.csv`). The import script reads this file and populates `orders` and `order_items`.

```bash
npx tsx script/import-csv.ts
```

Expected CSV columns: `Num`, `Name`, `Memo`, `Qty`, `U_M`, `Storage`, `Part`, `Check`, `Lot_Number`, `Barcode`, `Date`, `Route`, `Note`.

> The script is idempotent-safe — run it once on a fresh database. Re-running on an existing database will insert duplicates, so only run it after a `db:push` on an empty DB.

---

## Role Switching

The app has a role toggle in the top navigation bar (Supervisor / Staff). This switches which navigation links are visible:

- **Supervisor** sees: Dashboard, Order Queue, Create Run
- **Staff** sees: Pick Screen, Sign Off, Print

Role is stored in React context (`client/src/lib/role-context.tsx`) — it resets on page refresh. There is no authentication system; this is an internal warehouse tool.
