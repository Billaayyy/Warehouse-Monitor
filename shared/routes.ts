import { z } from "zod";
import { insertRunSchema, insertOrderSchema, runs, orders, orderItems } from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  runs: {
    today: {
      method: "GET" as const,
      path: "/api/runs/today" as const,
      responses: {
        200: z.array(z.custom<typeof runs.$inferSelect>()),
      },
    },
    list: {
      method: "GET" as const,
      path: "/api/runs" as const,
      responses: {
        200: z.array(z.custom<typeof runs.$inferSelect>()),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/runs" as const,
      input: insertRunSchema,
      responses: {
        201: z.custom<typeof runs.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  orders: {
    queueStatus: {
      method: "GET" as const,
      path: "/api/orders/queue-status" as const,
      responses: {
        200: z.object({ pendingCount: z.number() }),
      },
    },
    list: {
      method: "GET" as const,
      path: "/api/orders" as const,
      responses: {
        200: z.array(z.custom<typeof orders.$inferSelect>()),
      },
    },
    sync: {
      method: "POST" as const,
      path: "/api/orders/sync" as const,
      responses: {
        200: z.object({ message: z.string(), syncedCount: z.number() }),
      },
    },
  },
  staff: {
    items: {
      method: "GET" as const,
      path: "/api/staff/items" as const,
      responses: {
        200: z.array(z.custom<typeof orderItems.$inferSelect>()),
      },
    },
    checkItem: {
      method: "PATCH" as const,
      path: "/api/staff/items/:id/check" as const,
      input: z.object({ checked: z.boolean() }),
      responses: {
        200: z.custom<typeof orderItems.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    signoff: {
      method: "POST" as const,
      path: "/api/staff/runs/:id/signoff" as const,
      input: z.object({
        pickerName: z.string().min(1),
        checkerName: z.string().min(1),
        action: z.enum(["start", "finish"]),
      }),
      responses: {
        200: z.custom<typeof runs.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    printRun: {
      method: "GET" as const,
      path: "/api/staff/runs/:id/print" as const,
      responses: {
        200: z.object({
          run: z.custom<typeof runs.$inferSelect>(),
          customers: z.array(
            z.object({
              customerName: z.string(),
              items: z.array(z.custom<typeof orderItems.$inferSelect>()),
            })
          ),
        }),
        404: errorSchemas.notFound,
      },
    },
  },
};

export function buildUrl(
  path: string,
  params?: Record<string, string | number>
): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type QueueStatusResponse = z.infer<typeof api.orders.queueStatus.responses[200]>;
