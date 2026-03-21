import { useState, useMemo, useCallback, useRef, memo } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, ChevronDown, ChevronRight,
  Search, Users, Package, Loader2,
} from "lucide-react";

import { insertRunSchema, type OrderItem } from "@shared/schema";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

// ─── Types ────────────────────────────────────────────────────────────────────
interface CustomerSummary {
  customerName: string;
  itemCount: number;
  orderNums: string[];
}

const STORAGE_TYPES = [
  { value: "DRY",     label: "DRY",     color: "text-amber-700 border-amber-200 bg-amber-50" },
  { value: "CHILLER", label: "CHILLER", color: "text-blue-600 border-blue-200 bg-blue-50" },
  { value: "FROZEN",  label: "FROZEN",  color: "text-cyan-600 border-cyan-200 bg-cyan-50" },
  { value: "AC",      label: "AC",      color: "text-violet-600 border-violet-200 bg-violet-50" },
];
const PARTS = [1, 2, 3, 4, 5, 6];

const formSchema = insertRunSchema.extend({
  date: z.date(),
  part: z.coerce.number().min(1).max(6),
}).omit({ area: true });
type FormValues = z.infer<typeof formSchema>;

// Pure-HTML checkbox — no Radix UI, no internal state → cannot cause infinite loops
function SimpleCheck({
  checked,
  indeterminate,
  size = "md",
  testId,
}: {
  checked: boolean;
  indeterminate?: boolean;
  size?: "sm" | "md";
  testId?: string;
}) {
  const dim = size === "sm" ? "w-4 h-4" : "w-5 h-5";
  const active = checked || indeterminate;
  return (
    <div
      data-testid={testId}
      className={`shrink-0 rounded-sm border-2 border-primary flex items-center justify-center transition-colors select-none ${dim} ${active ? "bg-primary" : "bg-background"}`}
    >
      {checked && (
        <svg className="w-2.5 h-2.5 text-primary-foreground" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 6l3 3 5-5" />
        </svg>
      )}
      {indeterminate && !checked && (
        <div className="w-2.5 h-0.5 bg-primary-foreground rounded-full" />
      )}
    </div>
  );
}

// Shared fetch function for customer items — defined outside component so it's stable
function makeCustomerItemsFetcher(customerName: string, storageType: string, part: number) {
  return async (): Promise<OrderItem[]> => {
    const params = new URLSearchParams({ customer: customerName, storageType, part: String(part) });
    const res = await fetch(`/api/orders/customer-items?${params}`);
    if (!res.ok) throw new Error("Failed to fetch customer items");
    return res.json();
  };
}

// ─── CustomerRow ──────────────────────────────────────────────────────────────
const CustomerRow = memo(function CustomerRow({
  customer,
  storageType,
  part,
  selectedIds,
  onToggleItem,
  onToggleAll,
}: {
  customer: CustomerSummary;
  storageType: string;
  part: number;
  selectedIds: Set<number>;
  onToggleItem: (id: number) => void;
  onToggleAll: (ids: number[], select: boolean) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const qc = useQueryClient();

  // Keep onToggleAll stable without useEffect
  const onToggleAllRef = useRef(onToggleAll);
  onToggleAllRef.current = onToggleAll;

  const queryKey = ["/api/orders/customer-items", customer.customerName, storageType, part] as const;

  const { data: items, isLoading } = useQuery<OrderItem[]>({
    queryKey,
    queryFn: makeCustomerItemsFetcher(customer.customerName, storageType, part),
    enabled: expanded,
    staleTime: 60_000,
  });

  // NO useEffect — derived state only
  const itemIds = useMemo(() => items?.map(i => i.id) ?? [], [items]);
  const selectedCount = useMemo(
    () => itemIds.filter(id => selectedIds.has(id)).length,
    [itemIds, selectedIds]
  );
  const allSelected = itemIds.length > 0 && selectedCount === itemIds.length;
  const someSelected = selectedCount > 0 && !allSelected;

  // Async handler: if items already cached → instant; otherwise fetch first, then toggle
  async function handleCustomerCheck(e: React.MouseEvent) {
    e.stopPropagation();
    const shouldSelect = !allSelected;
    setExpanded(true);

    const currentItems = items ?? await qc.fetchQuery({
      queryKey,
      queryFn: makeCustomerItemsFetcher(customer.customerName, storageType, part),
      staleTime: 60_000,
    });
    onToggleAllRef.current(currentItems.map(i => i.id), shouldSelect);
  }

  const storageColor = STORAGE_TYPES.find(s => s.value === storageType)?.color || "";

  return (
    <div className="border border-border/50 rounded-xl overflow-hidden" data-testid={`customer-row-${customer.customerName}`}>
      {/* Customer Header Row */}
      <div
        className={`flex items-center gap-3 px-4 py-3 select-none ${
          selectedCount > 0 ? "bg-primary/5" : "bg-white hover:bg-muted/30"
        }`}
      >
        {/* Customer checkbox — stopPropagation so expand doesn't also fire */}
        <div onClick={handleCustomerCheck} className="cursor-pointer">
          <SimpleCheck
            checked={allSelected}
            indeterminate={someSelected && !allSelected}
            size="md"
            testId={`checkbox-customer-${customer.customerName}`}
          />
        </div>

        {/* Customer name + meta — click to expand/collapse */}
        <div
          className="flex-1 min-w-0 cursor-pointer"
          onClick={() => setExpanded(prev => !prev)}
        >
          <p className="font-semibold text-sm text-foreground truncate">{customer.customerName}</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {customer.itemCount} item{customer.itemCount !== 1 ? "s" : ""}
            {" · "}
            {customer.orderNums.slice(0, 2).join(", ")}
            {customer.orderNums.length > 2 ? ` +${customer.orderNums.length - 2}` : ""}
          </p>
        </div>

        {selectedCount > 0 && (
          <Badge className="bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full flex-shrink-0">
            {selectedCount} dipilih
          </Badge>
        )}

        <button
          type="button"
          onClick={() => setExpanded(prev => !prev)}
          className="text-muted-foreground flex-shrink-0 p-1 rounded hover:bg-muted transition-colors"
        >
          {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </div>

      {/* Expanded Item Table */}
      {expanded && (
        <div className="border-t border-border/40 bg-muted/10">
          {isLoading ? (
            <div className="p-4 space-y-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-8 w-full rounded" />)}
            </div>
          ) : !items || items.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground text-center">Tidak ada item.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border/30 bg-muted/20">
                    <th className="w-8 py-2 px-3 text-center">
                      <div
                        className="cursor-pointer flex justify-center"
                        onClick={() => onToggleAll(itemIds, !allSelected)}
                      >
                        <SimpleCheck
                          checked={allSelected}
                          indeterminate={someSelected && !allSelected}
                          size="sm"
                        />
                      </div>
                    </th>
                    <th className="py-2 px-3 text-left font-semibold text-muted-foreground uppercase tracking-wider">No. SO</th>
                    <th className="py-2 px-3 text-left font-semibold text-muted-foreground uppercase tracking-wider">Produk</th>
                    <th className="py-2 px-3 text-right font-semibold text-muted-foreground uppercase tracking-wider">QTY</th>
                    <th className="py-2 px-3 text-center font-semibold text-muted-foreground uppercase tracking-wider">UoM</th>
                    <th className="py-2 px-3 text-center font-semibold text-muted-foreground uppercase tracking-wider">Storage</th>
                    <th className="py-2 px-3 text-left font-semibold text-muted-foreground uppercase tracking-wider">Lot</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const isSelected = selectedIds.has(item.id);
                    const st = STORAGE_TYPES.find(s => s.value === item.storageType);
                    return (
                      <tr
                        key={item.id}
                        className={`border-b border-border/20 transition-colors ${
                          isSelected ? "bg-primary/5" : "hover:bg-muted/20"
                        }`}
                        data-testid={`item-row-${item.id}`}
                      >
                        {/* Checkbox cell — click only toggles this item */}
                        <td
                          className="py-2 px-3 text-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleItem(item.id);
                          }}
                        >
                          <div className="flex justify-center">
                            <SimpleCheck
                              checked={isSelected}
                              size="sm"
                              testId={`checkbox-item-${item.id}`}
                            />
                          </div>
                        </td>
                        <td className="py-2 px-3 font-mono text-muted-foreground whitespace-nowrap">{item.orderNum}</td>
                        {/* Product name cell — click also toggles item */}
                        <td
                          className="py-2 px-3 font-medium text-foreground max-w-xs cursor-pointer"
                          onClick={() => onToggleItem(item.id)}
                        >
                          <span className="line-clamp-2">{item.productName}</span>
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-foreground">{item.quantity}</td>
                        <td className="py-2 px-3 text-center text-muted-foreground">{item.unitOfMeasure || "—"}</td>
                        <td className="py-2 px-3 text-center">
                          <Badge variant="outline" className={`text-xs font-bold px-1.5 py-0 border ${st?.color || ""}`}>
                            {item.storageType}
                          </Badge>
                        </td>
                        <td className="py-2 px-3 text-muted-foreground whitespace-nowrap">{item.lotNumber || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function CreateRun() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [storageType, setStorageType] = useState("DRY");
  const [part, setPart] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState("");

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      date: new Date(),
      truckType: "DRY",
      part: 1,
      pickerName: "",
      checkerName: "",
      status: "planned",
      startTime: null,
      finishTime: null,
    },
  });

  // Stable toggle callbacks — avoids infinite re-render in children
  const toggleItem = useCallback((id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const toggleAll = useCallback((ids: number[], select: boolean) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (select) ids.forEach(id => next.add(id));
      else ids.forEach(id => next.delete(id));
      return next;
    });
  }, []);

  const clearAll = useCallback(() => setSelectedIds(new Set()), []);

  // Customer list
  const { data: customers, isLoading: isLoadingCustomers } = useQuery<CustomerSummary[]>({
    queryKey: ["/api/orders/customers", storageType, part],
    queryFn: async () => {
      const params = new URLSearchParams({ storageType, part: String(part) });
      const res = await fetch(`/api/orders/customers?${params}`);
      if (!res.ok) throw new Error("Failed to fetch customers");
      return res.json();
    },
  });

  const filteredCustomers = useMemo(() => {
    if (!customers) return [];
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(c => c.customerName.toLowerCase().includes(q));
  }, [customers, search]);

  const createMutation = useMutation({
    mutationFn: async (data: FormValues) => {
      const payload = {
        ...data,
        area: `${data.truckType} Part ${data.part}`,
        date: format(data.date, "yyyy-MM-dd"),
        selectedItemIds: Array.from(selectedIds),
      };
      const res = await fetch(api.runs.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Failed to create run" }));
        throw new Error(err.message || "Failed to create run");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.runs.today.path] });
      queryClient.invalidateQueries({ queryKey: [api.runs.list.path] });
      toast({ title: "Run Dibuat", description: `${selectedIds.size} item ditambahkan ke run ini.` });
      setLocation("/");
    },
    onError: (error) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  function onSubmit(data: FormValues) {
    if (selectedIds.size === 0) {
      toast({ variant: "destructive", title: "Pilih item terlebih dahulu", description: "Centang minimal 1 produk sebelum membuat run." });
      return;
    }
    createMutation.mutate(data);
  }

  const storageInfo = STORAGE_TYPES.find(s => s.value === storageType);

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-8">

      <header>
        <Button
          variant="ghost" size="sm"
          onClick={() => setLocation("/")}
          className="mb-3 text-muted-foreground hover:text-foreground"
          data-testid="button-back"
          type="button"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
        </Button>
        <h1 className="text-3xl font-display font-bold text-foreground">Create New Run</h1>
        <p className="text-muted-foreground mt-1">Pilih customer dan produk yang akan dikirim dalam sesi ini.</p>
      </header>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

          {/* ── Session Config ── */}
          <Card className="border-border/50 shadow-sm bg-white rounded-2xl">
            <CardHeader className="border-b border-border/40 bg-muted/20 pb-4">
              <CardTitle className="text-base">Session Details</CardTitle>
              <CardDescription>Storage type, part, tanggal, dan petugas run ini.</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {/* Date */}
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Tanggal</FormLabel>
                      <FormControl>
                        <input
                          type="date"
                          data-testid="input-run-date"
                          value={field.value ? format(field.value, "yyyy-MM-dd") : ""}
                          onChange={(e) => {
                            const d = e.target.value ? new Date(e.target.value + "T00:00:00") : undefined;
                            field.onChange(d);
                          }}
                          className="h-10 w-full px-3 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Storage Type */}
                <FormField
                  control={form.control}
                  name="truckType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Storage</FormLabel>
                      <FormControl>
                        <select
                          data-testid="select-storage-type"
                          value={field.value}
                          onChange={(e) => {
                            field.onChange(e.target.value);
                            setStorageType(e.target.value);
                            setSelectedIds(new Set());
                          }}
                          className="h-10 w-full px-3 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                          {STORAGE_TYPES.map(s => (
                            <option key={s.value} value={s.value}>{s.label}</option>
                          ))}
                        </select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Part */}
                <FormField
                  control={form.control}
                  name="part"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Part</FormLabel>
                      <FormControl>
                        <select
                          data-testid="select-part"
                          value={field.value}
                          onChange={(e) => {
                            const v = parseInt(e.target.value);
                            field.onChange(v);
                            setPart(v);
                            setSelectedIds(new Set());
                          }}
                          className="h-10 w-full px-3 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                          {PARTS.map(p => <option key={p} value={p}>Part {p}</option>)}
                        </select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Picker */}
                <FormField
                  control={form.control}
                  name="pickerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                        <Users className="w-3 h-3" /> Picker
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Nama picker" className="h-10 rounded-lg text-sm" data-testid="input-picker-name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Checker */}
                <FormField
                  control={form.control}
                  name="checkerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                        <Users className="w-3 h-3" /> Checker
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Nama checker" className="h-10 rounded-lg text-sm" data-testid="input-checker-name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* ── Customer List ── */}
          <Card className="border-border/50 shadow-sm bg-white rounded-2xl overflow-hidden">
            <CardHeader className="border-b border-border/40 bg-muted/20 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Package className="w-4 h-4" />
                    List Customer
                    <Badge variant="outline" className={`text-xs font-bold border ${storageInfo?.color || ""}`}>
                      {storageType} · Part {part}
                    </Badge>
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    {isLoadingCustomers ? "Memuat..." : `${filteredCustomers.length} customer · `}
                    {selectedIds.size > 0 && (
                      <span className="text-primary font-semibold">{selectedIds.size} item dipilih</span>
                    )}
                  </p>
                </div>
                {selectedIds.size > 0 && (
                  <Button
                    type="button" variant="outline" size="sm"
                    className="rounded-lg text-xs h-8"
                    onClick={clearAll}
                    data-testid="button-clear-all"
                  >
                    Hapus Semua Pilihan
                  </Button>
                )}
              </div>

              {/* Search */}
              <div className="relative mt-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder="Cari nama customer..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-9 h-9 rounded-lg text-sm"
                  data-testid="input-search-customer"
                />
              </div>
            </CardHeader>

            <CardContent className="p-4">
              {isLoadingCustomers ? (
                <div className="space-y-3">
                  {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}
                </div>
              ) : filteredCustomers.length === 0 ? (
                <div className="py-16 text-center text-muted-foreground">
                  <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="font-medium">
                    {search ? "Customer tidak ditemukan" : `Tidak ada data untuk ${storageType} Part ${part}`}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredCustomers.map((customer) => (
                    <CustomerRow
                      key={customer.customerName}
                      customer={customer}
                      storageType={storageType}
                      part={part}
                      selectedIds={selectedIds}
                      onToggleItem={toggleItem}
                      onToggleAll={toggleAll}
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* ── Action Buttons (non-sticky, always visible at bottom) ── */}
          <div className="flex items-center justify-between gap-4 bg-white border border-border/50 rounded-2xl px-6 py-4 shadow-sm">
            <p className="text-sm text-muted-foreground">
              {selectedIds.size > 0
                ? <span className="font-semibold text-primary">{selectedIds.size} produk dipilih untuk run ini</span>
                : "Centang produk yang akan dimasukkan ke run ini"}
            </p>
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl h-10 px-5"
                onClick={() => setLocation("/")}
                data-testid="button-cancel"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || selectedIds.size === 0}
                className="rounded-xl h-10 px-6 font-semibold shadow-sm gap-2"
                data-testid="button-submit"
              >
                {createMutation.isPending
                  ? <><Loader2 className="w-4 h-4 animate-spin" />Membuat...</>
                  : `Buat Run (${selectedIds.size} item)`
                }
              </Button>
            </div>
          </div>

        </form>
      </Form>
    </div>
  );
}
