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
    refetchInterval: 30000,
  });
}

export function useOrders(page = 0, pageSize = 50) {
  return useQuery({
    queryKey: [api.orders.list.path, page, pageSize],
    queryFn: async () => {
      const params = new URLSearchParams({
        limit: String(pageSize),
        offset: String(page * pageSize),
      });
      const res = await fetch(`${api.orders.list.path}?${params}`, { credentials: "include" });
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
      if (!res.ok) throw new Error("Failed to sync orders");
      const data = await res.json();
      return parseWithLogging(api.orders.sync.responses[200], data, "orders.sync");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.orders.queueStatus.path] });
      queryClient.invalidateQueries({ queryKey: [api.orders.list.path] });
      toast({
        title: "Sync Complete",
        description: "Orders are up to date.",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Sync Failed",
        description: error.message,
      });
    },
  });
}
