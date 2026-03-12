import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type Run, type OrderItem } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Thermometer, Package, ArrowRight, CheckCircle2, AlertCircle, ClipboardList } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function useRuns() {
  return useQuery<Run[]>({
    queryKey: [api.runs.list.path],
    queryFn: async () => {
      const res = await fetch(api.runs.list.path);
      if (!res.ok) throw new Error("Failed to fetch runs");
      return res.json();
    },
  });
}

function usePickItems(storageType: string, part: number) {
  return useQuery<OrderItem[]>({
    queryKey: [api.staff.items.path, storageType, part],
    queryFn: async () => {
      const params = new URLSearchParams({ storageType, part: String(part) });
      const res = await fetch(`${api.staff.items.path}?${params}`);
      if (!res.ok) throw new Error("Failed to fetch items");
      return res.json();
    },
    enabled: !!storageType,
  });
}

export default function StaffPick() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: runs, isLoading: runsLoading } = useRuns();
  const [selectedRunId, setSelectedRunId] = useState<string>("");
  const selectedRun = runs?.find((r) => r.id === parseInt(selectedRunId));

  const storageType = selectedRun?.truckType || "";
  const part = selectedRun?.part || 1;

  const { data: items, isLoading: itemsLoading } = usePickItems(storageType, part);

  const checkMutation = useMutation({
    mutationFn: async ({ id, checked }: { id: number; checked: boolean }) => {
      const url = buildUrl(api.staff.checkItem.path, { id });
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checked }),
      });
      if (!res.ok) throw new Error("Failed to update item");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.staff.items.path, storageType, part] });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Gagal memperbarui item" });
    },
  });

  const checkedCount = items?.filter((i) => i.checked).length || 0;
  const totalCount = items?.length || 0;
  const allChecked = totalCount > 0 && checkedCount === totalCount;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header>
        <div className="flex items-center gap-3 mb-1">
          <div className="bg-primary/10 text-primary p-2 rounded-lg">
            <ClipboardList className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Pick Screen</h1>
        </div>
        <p className="text-muted-foreground text-sm">Centang setiap item yang sudah dipetik.</p>
      </header>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Pilih Run Aktif</CardTitle>
          <CardDescription>Pilih run yang sedang Anda kerjakan hari ini.</CardDescription>
        </CardHeader>
        <CardContent>
          {runsLoading ? (
            <Skeleton className="h-10 w-full" />
          ) : (
            <Select value={selectedRunId} onValueChange={setSelectedRunId}>
              <SelectTrigger className="w-full" data-testid="select-run">
                <SelectValue placeholder="Pilih run..." />
              </SelectTrigger>
              <SelectContent>
                {runs?.map((run) => (
                  <SelectItem key={run.id} value={String(run.id)} data-testid={`run-option-${run.id}`}>
                    {run.area} — {run.truckType} (Part {run.part}) [{run.status}]
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </CardContent>
      </Card>

      {selectedRun && (
        <div className="flex flex-wrap gap-3 items-center">
          <Badge
            variant="outline"
            className={`px-3 py-1 font-semibold gap-1.5 ${selectedRun.truckType === "Chilled" ? "text-blue-600 border-blue-200 bg-blue-50" : "text-amber-600 border-amber-200 bg-amber-50"}`}
          >
            {selectedRun.truckType === "Chilled" ? (
              <Thermometer className="w-3.5 h-3.5" />
            ) : (
              <Package className="w-3.5 h-3.5" />
            )}
            {selectedRun.truckType}
          </Badge>
          <Badge variant="outline" className="px-3 py-1 font-semibold">
            Part {selectedRun.part}
          </Badge>
          <Badge variant="outline" className="px-3 py-1 font-semibold">
            {checkedCount} / {totalCount} item selesai
          </Badge>
        </div>
      )}

      {selectedRun && (
        <>
          {itemsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-16 w-full rounded-lg" />
              ))}
            </div>
          ) : !items || items.length === 0 ? (
            <div className="p-12 text-center border border-dashed rounded-xl">
              <AlertCircle className="w-8 h-8 mx-auto text-muted-foreground mb-3" />
              <p className="font-medium text-foreground">Tidak ada item untuk run ini</p>
              <p className="text-sm text-muted-foreground mt-1">
                Tidak ada order item yang cocok dengan {selectedRun.truckType} Part {selectedRun.part}.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-start gap-4 p-4 rounded-xl border transition-all duration-200 ${
                    item.checked
                      ? "bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-800"
                      : "bg-card border-border"
                  }`}
                  data-testid={`item-row-${item.id}`}
                >
                  <Checkbox
                    checked={item.checked}
                    onCheckedChange={(val) =>
                      checkMutation.mutate({ id: item.id, checked: !!val })
                    }
                    data-testid={`checkbox-item-${item.id}`}
                    className="w-5 h-5 mt-0.5 flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className={`font-semibold text-sm leading-tight ${item.checked ? "line-through text-muted-foreground" : "text-foreground"}`}>
                      {item.productName}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.customerName}</p>
                    <div className="flex flex-wrap gap-2 mt-1.5">
                      {item.orderNum && (
                        <span className="text-xs text-muted-foreground font-mono">{item.orderNum}</span>
                      )}
                      {item.lotNumber && (
                        <span className="text-xs text-muted-foreground">Lot: {item.lotNumber}</span>
                      )}
                      {item.barcode && (
                        <span className="text-xs text-muted-foreground font-mono">#{item.barcode}</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 flex flex-col items-end gap-1">
                    <span className="text-base font-bold text-foreground">{item.quantity}</span>
                    <span className="text-xs text-muted-foreground">pcs</span>
                  </div>
                  {item.checked && (
                    <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                  )}
                </div>
              ))}
            </div>
          )}

          {allChecked && (
            <div className="pt-4">
              <Card className="border-green-200 bg-green-50 dark:bg-green-950/20">
                <CardContent className="p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-6 h-6 text-green-500" />
                    <div>
                      <p className="font-semibold text-green-800 dark:text-green-300">Semua item sudah dipetik!</p>
                      <p className="text-sm text-green-600 dark:text-green-400">Lanjut ke proses Sign Off.</p>
                    </div>
                  </div>
                  <Button
                    onClick={() => setLocation(`/staff/signoff/${selectedRunId}`)}
                    className="gap-2 flex-shrink-0"
                    data-testid="button-goto-signoff"
                  >
                    Sign Off
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}

          {!allChecked && totalCount > 0 && (
            <div className="pt-2 flex justify-end">
              <Button
                variant="outline"
                onClick={() => setLocation(`/staff/signoff/${selectedRunId}`)}
                className="gap-2"
                data-testid="button-skip-signoff"
              >
                Lewati & Sign Off
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
