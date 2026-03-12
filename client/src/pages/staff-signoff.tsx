import { useParams, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { type Run } from "@shared/schema";
import { api, buildUrl } from "@shared/routes";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Clock, Users, CheckCircle2, Printer, ArrowLeft, Play, Square } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const signoffSchema = z.object({
  pickerName: z.string().min(1, "Nama picker wajib diisi"),
  checkerName: z.string().min(1, "Nama checker wajib diisi"),
});

type SignoffValues = z.infer<typeof signoffSchema>;

function useRun(id: number) {
  return useQuery<Run>({
    queryKey: [api.runs.list.path, id],
    queryFn: async () => {
      const res = await fetch(`/api/runs/${id}`);
      if (!res.ok) throw new Error("Run not found");
      return res.json();
    },
    enabled: !!id,
  });
}

function useAllRuns() {
  return useQuery<Run[]>({
    queryKey: [api.runs.list.path],
    queryFn: async () => {
      const res = await fetch(api.runs.list.path);
      if (!res.ok) throw new Error("Failed to fetch runs");
      return res.json();
    },
  });
}

export default function StaffSignoff() {
  const params = useParams<{ runId: string }>();
  const [selectedId, setSelectedId] = useState("");
  const runId = parseInt(params.runId || selectedId || "0");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: allRuns } = useAllRuns();
  const { data: run, isLoading } = useRun(runId);

  // No runId in URL – show run selector
  if (!params.runId) {
    return (
      <div className="max-w-xl mx-auto space-y-6 animate-in fade-in duration-300">
        <header>
          <div className="flex items-center gap-3 mb-1">
            <div className="bg-primary/10 text-primary p-2 rounded-lg">
              <Users className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Sign Off</h1>
          </div>
          <p className="text-sm text-muted-foreground">Pilih run untuk dilakukan sign off.</p>
        </header>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pilih Run</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select value={selectedId} onValueChange={setSelectedId}>
              <SelectTrigger data-testid="select-signoff-run">
                <SelectValue placeholder="Pilih run..." />
              </SelectTrigger>
              <SelectContent>
                {allRuns?.map((r) => (
                  <SelectItem key={r.id} value={String(r.id)}>
                    {r.area} — {r.truckType} Part {r.part} [{r.status}]
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              disabled={!selectedId}
              className="w-full"
              onClick={() => setLocation(`/staff/signoff/${selectedId}`)}
              data-testid="button-go-signoff"
            >
              Lanjut ke Sign Off
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const form = useForm<SignoffValues>({
    resolver: zodResolver(signoffSchema),
    defaultValues: {
      pickerName: run?.pickerName || "",
      checkerName: run?.checkerName || "",
    },
    values: {
      pickerName: run?.pickerName || "",
      checkerName: run?.checkerName || "",
    },
  });

  const signoffMutation = useMutation({
    mutationFn: async ({ action, ...data }: SignoffValues & { action: "start" | "finish" }) => {
      const url = buildUrl(api.staff.signoff.path, { id: runId });
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, action }),
      });
      if (!res.ok) throw new Error("Sign off failed");
      return res.json() as Promise<Run>;
    },
    onSuccess: (updatedRun, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.runs.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.runs.today.path] });
      queryClient.setQueryData([api.runs.list.path, runId], updatedRun);
      toast({
        title: variables.action === "start" ? "Run Dimulai" : "Run Selesai",
        description:
          variables.action === "start"
            ? "Waktu mulai telah dicatat otomatis."
            : "Waktu selesai telah dicatat. Lanjut ke Print View.",
      });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Gagal menyimpan sign off" });
    },
  });

  function onStart(data: SignoffValues) {
    signoffMutation.mutate({ ...data, action: "start" });
  }

  function onFinish(data: SignoffValues) {
    signoffMutation.mutate({ ...data, action: "finish" });
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!run) {
    return (
      <div className="p-12 text-center">
        <p className="text-muted-foreground">Run tidak ditemukan.</p>
        <Button variant="outline" className="mt-4" onClick={() => setLocation("/staff/pick")}>
          Kembali
        </Button>
      </div>
    );
  }

  const isCompleted = run.status === "completed";
  const isActive = run.status === "active";

  return (
    <div className="max-w-xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/staff/pick")}
          className="mb-3 text-muted-foreground"
          data-testid="button-back-pick"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Kembali ke Pick
        </Button>
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary p-2 rounded-lg">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Sign Off</h1>
            <p className="text-sm text-muted-foreground">
              {run.area} — {run.truckType} Part {run.part}
            </p>
          </div>
        </div>
      </header>

      {/* Timestamps */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2 text-muted-foreground">
            <Clock className="w-4 h-4" />
            Pencatatan Waktu (Otomatis)
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Waktu Mulai</p>
            <p className="font-semibold text-foreground" data-testid="text-start-time">
              {run.startTime ? format(new Date(run.startTime), "HH:mm, dd MMM yyyy") : (
                <span className="text-muted-foreground italic">Belum dimulai</span>
              )}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Waktu Selesai</p>
            <p className="font-semibold text-foreground" data-testid="text-finish-time">
              {run.finishTime ? format(new Date(run.finishTime), "HH:mm, dd MMM yyyy") : (
                <span className="text-muted-foreground italic">Belum selesai</span>
              )}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Sign Off Form */}
      <Card>
        <CardHeader>
          <CardTitle>Identitas Staff</CardTitle>
          <CardDescription>
            Picker dan Checker wajib mengisi nama masing-masing sebelum Sign Off.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form className="space-y-4">
              <FormField
                control={form.control}
                name="pickerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold">Nama Picker</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Masukkan nama picker"
                        disabled={isCompleted}
                        data-testid="input-picker-name"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="checkerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold">Nama Checker</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Masukkan nama checker"
                        disabled={isCompleted}
                        data-testid="input-checker-name"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {!isCompleted && (
                <div className="flex gap-3 pt-2">
                  {!isActive && (
                    <Button
                      type="button"
                      onClick={form.handleSubmit(onStart)}
                      disabled={signoffMutation.isPending}
                      className="flex-1 gap-2"
                      data-testid="button-start-run"
                    >
                      <Play className="w-4 h-4" />
                      {signoffMutation.isPending ? "Menyimpan..." : "Mulai Run"}
                    </Button>
                  )}
                  {isActive && (
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={form.handleSubmit(onFinish)}
                      disabled={signoffMutation.isPending}
                      className="flex-1 gap-2"
                      data-testid="button-finish-run"
                    >
                      <Square className="w-4 h-4" />
                      {signoffMutation.isPending ? "Menyimpan..." : "Selesaikan Run"}
                    </Button>
                  )}
                </div>
              )}
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Completed state → go to print */}
      {isCompleted && (
        <Card className="border-green-200 bg-green-50 dark:bg-green-950/20">
          <CardContent className="p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-green-500 flex-shrink-0" />
              <div>
                <p className="font-semibold text-green-800 dark:text-green-300">Run telah selesai!</p>
                <p className="text-sm text-green-600 dark:text-green-400">Waktu tercatat otomatis oleh sistem.</p>
              </div>
            </div>
            <Button
              onClick={() => setLocation(`/staff/print/${runId}`)}
              variant="outline"
              className="gap-2 flex-shrink-0 border-green-300"
              data-testid="button-goto-print"
            >
              <Printer className="w-4 h-4" />
              Print View
            </Button>
          </CardContent>
        </Card>
      )}

      {isActive && !isCompleted && (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            onClick={() => setLocation(`/staff/print/${runId}`)}
            className="gap-2 text-muted-foreground"
            data-testid="button-preview-print"
          >
            <Printer className="w-4 h-4" />
            Preview Print
          </Button>
        </div>
      )}
    </div>
  );
}
