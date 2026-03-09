import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useQueueStatus() {
  return useQuery({
    queryKey: [api.orders.queueStatus.path],
    queryFn: async () => {
      const res = await fetch(api.orders.queueStatus.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch queue status");
      const data = await res.json();
      return parseWithLogging(api.orders.queueStatus.responses[200], data, "orders.queueStatus");
    },
    refetchInterval: 30000, // Poll every 30s to keep queue up to date
  });
}

export function useOrders() {
  return useQuery({
    queryKey: [api.orders.list.path],
    queryFn: async () => {
      const res = await fetch(api.orders.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch orders");
      const data = await res.json();
      return parseWithLogging(api.orders.list.responses[200], data, "orders.list");
    },
  });
}

export function useSyncOrders() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async () => {
      const res = await fetch(api.orders.sync.path, {
        method: api.orders.sync.method,
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to sync orders from Odoo");
      const data = await res.json();
      return parseWithLogging(api.orders.sync.responses[200], data, "orders.sync");
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.orders.queueStatus.path] });
      queryClient.invalidateQueries({ queryKey: [api.orders.list.path] });
      toast({
        title: "Sync Complete",
        description: `Successfully synced ${data.syncedCount} new orders.`,
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Sync Failed",
        description: error.message,
      });
    }
  });
}
