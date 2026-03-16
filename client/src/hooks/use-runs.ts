import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertRun } from "@shared/schema";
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

export function useTodayRuns() {
  return useQuery({
    queryKey: [api.runs.today.path],
    queryFn: async () => {
      const res = await fetch(api.runs.today.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch today's runs");
      const data = await res.json();
      return parseWithLogging(api.runs.today.responses[200], data, "runs.today");
    },
    refetchInterval: 15000,
  });
}

export function useRuns() {
  return useQuery({
    queryKey: [api.runs.list.path],
    queryFn: async () => {
      const res = await fetch(api.runs.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch all runs");
      const data = await res.json();
      return parseWithLogging(api.runs.list.responses[200], data, "runs.list");
    },
  });
}

export function useCreateRun() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertRun) => {
      const validated = api.runs.create.input.parse(data);
      const res = await fetch(api.runs.create.path, {
        method: api.runs.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const errorData = await res.json();
          const error = api.runs.create.responses[400].parse(errorData);
          throw new Error(error.message || "Validation failed");
        }
        throw new Error("Failed to create run");
      }

      const responseData = await res.json();
      return parseWithLogging(api.runs.create.responses[201], responseData, "runs.create");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.runs.today.path] });
      queryClient.invalidateQueries({ queryKey: [api.runs.list.path] });
      toast({
        title: "Run Created",
        description: "The delivery run was successfully scheduled.",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error creating run",
        description: error.message,
      });
    },
  });
}

export function useDeleteRun() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/runs/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete run");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.runs.today.path] });
      queryClient.invalidateQueries({ queryKey: [api.runs.list.path] });
      toast({ title: "Run Deleted", description: "The run has been removed." });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error deleting run",
        description: error.message,
      });
    },
  });
}

export function useRun(id: number) {
  return useQuery({
    queryKey: ["/api/runs", id],
    queryFn: async () => {
      const res = await fetch(buildUrl("/api/runs/:id", { id }), { credentials: "include" });
      if (!res.ok) throw new Error("Run not found");
      return res.json();
    },
    enabled: !!id,
  });
}
