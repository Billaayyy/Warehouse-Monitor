import { useState } from "react";
import { useOrders, useQueueStatus } from "@/hooks/use-orders";
import { format } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Inbox, AlertCircle, ChevronLeft, ChevronRight, LayoutList } from "lucide-react";

const PAGE_SIZE = 50;

export default function OrderQueue() {
  const [page, setPage] = useState(0);
  const { data: orders, isLoading, error } = useOrders(page, PAGE_SIZE);
  const { data: queueStatus } = useQueueStatus();

  const totalPages = queueStatus ? Math.ceil(queueStatus.pendingCount / PAGE_SIZE) : 1;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

      <header>
        <h1 className="text-3xl font-display font-bold text-foreground">Order Queue</h1>
        <p className="text-muted-foreground mt-1">
          {queueStatus ? (
            <span>
              <strong>{queueStatus.pendingCount.toLocaleString()}</strong> pending orders from CSV
            </span>
          ) : (
            "Loading..."
          )}
        </p>
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "CBU Orders", prefix: "SO/CBU", color: "text-blue-600 bg-blue-50 border-blue-100" },
          { label: "SFC Orders", prefix: "SO/SFC", color: "text-green-700 bg-green-50 border-green-100" },
          { label: "SBU Orders", prefix: "SO/SBU", color: "text-violet-600 bg-violet-50 border-violet-100" },
          { label: "Other", prefix: null, color: "text-slate-600 bg-slate-50 border-slate-100" },
        ].map((type) => (
          <Card key={type.label} className={`border shadow-sm ${type.color}`}>
            <CardContent className="p-4">
              <p className="text-xs font-semibold uppercase tracking-wider opacity-70">{type.label}</p>
              <p className="text-2xl font-display font-bold mt-1" data-testid={`text-count-${type.label.toLowerCase().replace(" ", "-")}`}>
                {queueStatus && orders ? (
                  orders.filter(o =>
                    type.prefix
                      ? o.orderNumber.startsWith(type.prefix)
                      : !["SO/CBU", "SO/SFC", "SO/SBU"].some(p => o.orderNumber.startsWith(p))
                  ).length
                ) : (
                  <span className="opacity-40">—</span>
                )}
              </p>
              <p className="text-xs opacity-60 mt-0.5">on this page</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-border/50 shadow-sm bg-white overflow-hidden rounded-2xl">
        {/* Pagination header */}
        <CardHeader className="border-b border-border/40 bg-muted/20 py-4 px-6 flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold text-muted-foreground flex items-center gap-2 uppercase tracking-wider">
            <LayoutList className="w-4 h-4" />
            Orders — Page {page + 1} of {totalPages}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-lg"
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0 || isLoading}
              data-testid="button-prev-page"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm text-muted-foreground font-medium w-20 text-center">
              {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, queueStatus?.pendingCount || 0)}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-lg"
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1 || isLoading}
              data-testid="button-next-page"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>

        {isLoading ? (
          <div className="p-8 space-y-3">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <div className="p-12 text-center text-destructive">
            <AlertCircle className="w-10 h-10 mx-auto mb-4 opacity-80" />
            <h3 className="font-bold text-lg">Failed to load orders</h3>
          </div>
        ) : !orders || orders.length === 0 ? (
          <div className="p-20 text-center flex flex-col items-center justify-center">
            <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-6">
              <Inbox className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-display font-bold">Queue is empty</h3>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="font-semibold text-muted-foreground uppercase tracking-wider text-xs py-4 pl-6">
                    Order Number
                  </TableHead>
                  <TableHead className="font-semibold text-muted-foreground uppercase tracking-wider text-xs py-4">
                    Type
                  </TableHead>
                  <TableHead className="font-semibold text-muted-foreground uppercase tracking-wider text-xs py-4">
                    Date Received
                  </TableHead>
                  <TableHead className="font-semibold text-muted-foreground uppercase tracking-wider text-xs py-4">
                    Status
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => {
                  const type = order.orderNumber.startsWith("SO/CBU") ? "CBU"
                    : order.orderNumber.startsWith("SO/SFC") ? "SFC"
                    : order.orderNumber.startsWith("SO/SBU") ? "SBU"
                    : "OTHER";

                  const typeColor = type === "CBU" ? "bg-blue-50 text-blue-700 border-blue-200"
                    : type === "SFC" ? "bg-green-50 text-green-700 border-green-200"
                    : type === "SBU" ? "bg-violet-50 text-violet-700 border-violet-200"
                    : "bg-slate-50 text-slate-600 border-slate-200";

                  return (
                    <TableRow
                      key={order.id}
                      className="hover:bg-muted/40 transition-colors"
                      data-testid={`row-order-${order.id}`}
                    >
                      <TableCell className="font-mono font-medium text-sm py-3 pl-6">
                        {order.orderNumber}
                      </TableCell>
                      <TableCell className="py-3">
                        <Badge variant="outline" className={`text-xs font-bold px-2 py-0.5 rounded-md border ${typeColor}`}>
                          {type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm py-3">
                        {order.dateReceived
                          ? format(new Date(order.dateReceived), "dd MMM yyyy")
                          : "—"}
                      </TableCell>
                      <TableCell className="py-3">
                        <Badge
                          variant="secondary"
                          className={`font-medium px-2.5 py-0.5 rounded-full text-xs ${
                            order.status === "pending"
                              ? "bg-amber-100 text-amber-800"
                              : order.status === "allocated"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                          data-testid={`status-order-${order.id}`}
                        >
                          {order.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}
