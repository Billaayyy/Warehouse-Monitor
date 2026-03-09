import { useOrders, useSyncOrders } from "@/hooks/use-orders";
import { format } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { RefreshCw, Inbox, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function OrderQueue() {
  const { data: orders, isLoading, error } = useOrders();
  const syncMutation = useSyncOrders();

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Order Queue</h1>
          <p className="text-muted-foreground mt-2">Manage incoming orders from Odoo.</p>
        </div>
        
        <Button 
          onClick={() => syncMutation.mutate()} 
          disabled={syncMutation.isPending}
          className="rounded-xl px-6 py-6 h-auto font-semibold shadow-sm hover:shadow-md transition-all gap-2"
        >
          <RefreshCw className={`w-5 h-5 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
          {syncMutation.isPending ? "Syncing with Odoo..." : "Sync Odoo Data"}
        </Button>
      </header>

      <Card className="border-border/50 shadow-sm bg-white overflow-hidden rounded-2xl">
        {isLoading ? (
          <div className="p-8 space-y-4">
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-16 w-full rounded-lg" />
            <Skeleton className="h-16 w-full rounded-lg" />
            <Skeleton className="h-16 w-full rounded-lg" />
          </div>
        ) : error ? (
           <div className="p-12 text-center text-destructive">
            <AlertCircle className="w-10 h-10 mx-auto mb-4 opacity-80" />
            <h3 className="font-bold text-lg">Failed to load orders</h3>
            <p className="mt-2 opacity-80">There was a problem communicating with the server.</p>
          </div>
        ) : orders?.length === 0 ? (
          <div className="p-20 text-center flex flex-col items-center justify-center">
            <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-6">
              <Inbox className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-display font-bold">Queue is empty</h3>
            <p className="text-muted-foreground mt-2 mb-6 max-w-sm">
              All orders have been processed or none have been synced from Odoo yet.
            </p>
            <Button variant="outline" onClick={() => syncMutation.mutate()} disabled={syncMutation.isPending} className="rounded-xl">
              <RefreshCw className={`w-4 h-4 mr-2 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
              Run Sync Check
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="font-semibold text-muted-foreground uppercase tracking-wider text-xs py-5">Order #</TableHead>
                  <TableHead className="font-semibold text-muted-foreground uppercase tracking-wider text-xs py-5">Date Received</TableHead>
                  <TableHead className="font-semibold text-muted-foreground uppercase tracking-wider text-xs py-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders?.map((order, index) => (
                  <TableRow key={order.id} className="hover:bg-muted/50 transition-colors">
                    <TableCell className="font-medium py-4">
                      {order.orderNumber}
                    </TableCell>
                    <TableCell className="text-muted-foreground py-4">
                      {order.dateReceived ? format(new Date(order.dateReceived), "MMM dd, yyyy HH:mm") : 'N/A'}
                    </TableCell>
                    <TableCell className="py-4">
                      <Badge 
                        variant="secondary"
                        className={`font-medium px-3 py-1 rounded-full ${
                          order.status === 'pending' ? 'bg-amber-100 text-amber-800 hover:bg-amber-100' :
                          order.status === 'allocated' ? 'bg-blue-100 text-blue-800 hover:bg-blue-100' :
                          'bg-emerald-100 text-emerald-800 hover:bg-emerald-100'
                        }`}
                      >
                        {order.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}
