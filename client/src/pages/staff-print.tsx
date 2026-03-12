import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type Run, type OrderItem } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Printer } from "lucide-react";
import { format } from "date-fns";

interface PrintData {
  run: Run;
  customers: { customerName: string; items: OrderItem[] }[];
}

function usePrintData(runId: number) {
  return useQuery<PrintData>({
    queryKey: ["/api/staff/runs", runId, "print"],
    queryFn: async () => {
      const url = buildUrl(api.staff.printRun.path, { id: runId });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch print data");
      return res.json();
    },
    enabled: !!runId,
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

export default function StaffPrint() {
  const params = useParams<{ runId: string }>();
  const [selectedId, setSelectedId] = useState("");
  const runId = parseInt(params.runId || selectedId || "0");
  const [, setLocation] = useLocation();
  const { data: allRuns } = useAllRuns();

  const { data, isLoading } = usePrintData(runId);

  // No runId in URL – show run selector
  if (!params.runId) {
    return (
      <div className="max-w-xl mx-auto space-y-6 animate-in fade-in duration-300">
        <header>
          <div className="flex items-center gap-3 mb-1">
            <div className="bg-primary/10 text-primary p-2 rounded-lg">
              <Printer className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Print View</h1>
          </div>
          <p className="text-sm text-muted-foreground">Pilih run untuk dicetak.</p>
        </header>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pilih Run</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select value={selectedId} onValueChange={setSelectedId}>
              <SelectTrigger data-testid="select-print-run">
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
              className="w-full gap-2"
              onClick={() => setLocation(`/staff/print/${selectedId}`)}
              data-testid="button-go-print"
            >
              <Printer className="w-4 h-4" />
              Buka Print View
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  function handlePrint() {
    window.print();
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-12 text-center">
        <p className="text-muted-foreground">Data tidak ditemukan.</p>
        <Button variant="outline" className="mt-4" onClick={() => setLocation("/staff/pick")}>
          Kembali
        </Button>
      </div>
    );
  }

  const { run, customers } = data;
  const totalItems = customers.reduce((sum, c) => sum + c.items.length, 0);
  const totalQty = customers.reduce(
    (sum, c) => sum + c.items.reduce((s, i) => s + i.quantity, 0),
    0
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Screen controls — hidden on print */}
      <div className="print:hidden flex items-center justify-between flex-wrap gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation(`/staff/signoff/${runId}`)}
          className="text-muted-foreground"
          data-testid="button-back-signoff"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Kembali ke Sign Off
        </Button>
        <Button onClick={handlePrint} className="gap-2" data-testid="button-print">
          <Printer className="w-4 h-4" />
          Cetak Laporan
        </Button>
      </div>

      {/* Print body */}
      <div id="print-area" className="bg-white rounded-xl border border-border p-6 space-y-6 print:rounded-none print:border-none print:p-0">
        {/* Header */}
        <div className="border-b pb-4 print:border-b-2">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-xl font-bold text-foreground print:text-2xl">PRINT CBU</h1>
              <p className="text-sm text-muted-foreground print:text-base">Laporan Pengambilan Barang</p>
            </div>
            <div className="text-right space-y-1 text-sm">
              <p>
                <span className="text-muted-foreground">Tanggal:</span>{" "}
                <strong>{format(new Date(run.date), "dd MMMM yyyy")}</strong>
              </p>
              <p>
                <span className="text-muted-foreground">Area:</span>{" "}
                <strong>{run.area}</strong>
              </p>
              <p>
                <span className="text-muted-foreground">Storage:</span>{" "}
                <strong>{run.truckType}</strong>
              </p>
              <p>
                <span className="text-muted-foreground">Part:</span>{" "}
                <strong>{run.part}</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Staff info row */}
        <div className="grid grid-cols-2 gap-6 text-sm border rounded-lg p-4 bg-muted/30 print:border print:bg-white">
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Picker</p>
            <p className="font-semibold text-foreground text-base">{run.pickerName || "—"}</p>
            <div className="space-y-0.5 text-muted-foreground text-xs">
              <p>
                Mulai:{" "}
                <span className="font-medium text-foreground">
                  {run.startTime ? format(new Date(run.startTime), "HH:mm") : "—"}
                </span>
              </p>
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Checker</p>
            <p className="font-semibold text-foreground text-base">{run.checkerName || "—"}</p>
            <div className="space-y-0.5 text-muted-foreground text-xs">
              <p>
                Selesai:{" "}
                <span className="font-medium text-foreground">
                  {run.finishTime ? format(new Date(run.finishTime), "HH:mm") : "—"}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Items grouped by customer */}
        <div className="space-y-6">
          {customers.map((customer, ci) => (
            <div key={ci} className="space-y-2">
              <div className="flex items-center gap-3">
                <h2 className="font-bold text-foreground text-base">{customer.customerName}</h2>
                <div className="flex-1 border-t border-dashed border-border" />
                <span className="text-xs text-muted-foreground">{customer.items.length} produk</span>
              </div>

              <table className="w-full text-sm" data-testid={`table-customer-${ci}`}>
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="pb-2 font-semibold text-muted-foreground w-8 text-center">No.</th>
                    <th className="pb-2 font-semibold text-muted-foreground">Produk</th>
                    <th className="pb-2 font-semibold text-muted-foreground text-center w-20">Qty</th>
                    <th className="pb-2 font-semibold text-muted-foreground text-center w-24 print:hidden">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {customer.items.map((item, ii) => (
                    <tr
                      key={item.id}
                      className="border-b border-border/40 last:border-0"
                      data-testid={`print-row-${item.id}`}
                    >
                      <td className="py-2 text-center text-muted-foreground">{ii + 1}</td>
                      <td className="py-2 font-medium">{item.productName}</td>
                      <td className="py-2 text-center font-bold">{item.quantity}</td>
                      <td className="py-2 text-center print:hidden">
                        <Badge
                          variant={item.checked ? "default" : "outline"}
                          className={`text-xs ${item.checked ? "bg-green-100 text-green-700 border-green-200" : ""}`}
                        >
                          {item.checked ? "Selesai" : "Pending"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>

        {/* Footer totals */}
        <div className="border-t pt-4 flex items-center justify-between text-sm flex-wrap gap-3">
          <p className="text-muted-foreground">
            Total:{" "}
            <strong className="text-foreground">{customers.length} customer</strong>,{" "}
            <strong className="text-foreground">{totalItems} item</strong>,{" "}
            <strong className="text-foreground">{totalQty} pcs</strong>
          </p>
          <p className="text-muted-foreground print:hidden">
            Dicetak:{" "}
            <strong className="text-foreground">
              {format(new Date(), "dd/MM/yyyy HH:mm")}
            </strong>
          </p>
        </div>

        {/* Signature boxes for print */}
        <div className="hidden print:grid grid-cols-2 gap-16 pt-8">
          <div className="text-center space-y-8">
            <p className="font-semibold">Picker</p>
            <div className="border-b border-foreground w-full" />
            <p className="text-sm">( {run.pickerName} )</p>
          </div>
          <div className="text-center space-y-8">
            <p className="font-semibold">Checker</p>
            <div className="border-b border-foreground w-full" />
            <p className="text-sm">( {run.checkerName} )</p>
          </div>
        </div>
      </div>
    </div>
  );
}
