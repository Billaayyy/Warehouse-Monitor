import { useTodayRuns, useDeleteRun } from "@/hooks/use-runs";
import { useQueueStatus } from "@/hooks/use-orders";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { AlertCircle, Clock, Truck, Users, LayoutList, Plus, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";

const STORAGE_COLORS: Record<string, string> = {
  DRY: "text-amber-700 border-amber-200 bg-amber-50",
  CHILLER: "text-blue-600 border-blue-200 bg-blue-50",
  FROZEN: "text-cyan-600 border-cyan-200 bg-cyan-50",
  AC: "text-violet-600 border-violet-200 bg-violet-50",
};

const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-100 text-green-800 border-green-200",
  completed: "bg-slate-100 text-slate-600 border-slate-200",
  planned: "bg-amber-50 text-amber-700 border-amber-200",
};

export default function Dashboard() {
  const { data: runs, isLoading: isRunsLoading, error: runsError } = useTodayRuns();
  const { data: queue, isLoading: isQueueLoading } = useQueueStatus();
  const deleteMutation = useDeleteRun();

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

      <header className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            {new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <Link href="/create-run">
          <Button className="rounded-xl px-5 h-11 font-semibold shadow-sm gap-2" data-testid="button-create-run">
            <Plus className="w-4 h-4" />
            Create Run
          </Button>
        </Link>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="col-span-1 border-border/50 shadow-sm overflow-hidden relative group bg-white">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-10 -mt-10 transition-transform group-hover:scale-110 duration-700" />
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <LayoutList className="w-4 h-4" />
              Order Queue
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isQueueLoading ? (
              <Skeleton className="h-16 w-24 rounded-lg mt-2" />
            ) : (
              <div className="mt-2 flex items-baseline gap-3">
                <span className="text-6xl font-display font-bold text-foreground tracking-tighter" data-testid="text-pending-count">
                  {queue?.pendingCount || 0}
                </span>
                <span className="text-muted-foreground font-medium">orders pending</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1 md:col-span-2 border-border/50 shadow-sm bg-gradient-to-br from-primary to-primary/90 text-primary-foreground">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-primary-foreground/80 flex items-center gap-2">
              <Truck className="w-4 h-4" />
              Today's Operations
            </CardTitle>
          </CardHeader>
          <CardContent className="flex h-[calc(100%-4rem)] items-center">
            {isRunsLoading ? (
              <Skeleton className="h-10 w-48 bg-primary-foreground/20 rounded-lg" />
            ) : (
              <div className="flex items-center gap-8 w-full">
                <div>
                  <div className="text-4xl font-display font-bold" data-testid="text-runs-count">
                    {runs?.length || 0}
                  </div>
                  <div className="text-primary-foreground/80 font-medium mt-1">Runs Today</div>
                </div>
                <div className="w-px h-12 bg-primary-foreground/20" />
                <div>
                  <div className="text-4xl font-display font-bold">
                    {runs?.filter(r => r.status === "active").length || 0}
                  </div>
                  <div className="text-primary-foreground/80 font-medium mt-1">Currently Active</div>
                </div>
                <div className="w-px h-12 bg-primary-foreground/20" />
                <div>
                  <div className="text-4xl font-display font-bold">
                    {runs?.filter(r => r.status === "completed").length || 0}
                  </div>
                  <div className="text-primary-foreground/80 font-medium mt-1">Completed</div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-display font-bold flex items-center gap-2">
            <Clock className="w-5 h-5 text-muted-foreground" />
            Today's Runs
          </h2>
        </div>

        {isRunsLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32 w-full rounded-2xl" />
            ))}
          </div>
        ) : runsError ? (
          <div className="p-8 text-center border border-dashed rounded-2xl bg-destructive/5 text-destructive">
            <AlertCircle className="w-8 h-8 mx-auto mb-3" />
            <p className="font-medium">Failed to load today's runs.</p>
          </div>
        ) : !runs || runs.length === 0 ? (
          <div className="p-16 text-center border border-dashed border-border/60 rounded-2xl bg-white shadow-sm">
            <div className="bg-muted w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Truck className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-bold text-foreground">No runs planned today</h3>
            <p className="text-muted-foreground mt-2 max-w-sm mx-auto mb-6">
              There are no delivery runs scheduled for today.
            </p>
            <Link href="/create-run">
              <Button className="rounded-xl gap-2" data-testid="button-create-first-run">
                <Plus className="w-4 h-4" /> Create First Run
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {runs.map((run, index) => (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
                key={run.id}
              >
                <Card
                  className="hover:shadow-md transition-shadow duration-300 border-border/50 bg-white"
                  data-testid={`card-run-${run.id}`}
                >
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Area</span>
                        <h3 className="text-xl font-display font-bold mt-0.5">{run.area}</h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className={`text-xs font-semibold rounded-full px-2.5 py-0.5 border ${STATUS_COLORS[run.status] || "bg-muted"}`}
                          data-testid={`status-run-${run.id}`}
                        >
                          {run.status}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg"
                          onClick={() => deleteMutation.mutate(run.id)}
                          disabled={deleteMutation.isPending}
                          data-testid={`button-delete-run-${run.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between py-2.5 border-y border-border/40">
                        <span className="text-sm text-muted-foreground flex items-center gap-2">
                          <Truck className="w-4 h-4" /> Storage / Part
                        </span>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={`font-bold text-xs bg-white ${STORAGE_COLORS[run.truckType] || "text-muted-foreground border-border"}`}
                            data-testid={`text-storage-${run.id}`}
                          >
                            {run.truckType}
                          </Badge>
                          <span className="text-xs text-muted-foreground font-medium">
                            Part {run.part}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 pt-1">
                        <div>
                          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold flex items-center gap-1.5 mb-1">
                            <Users className="w-3 h-3" /> Picker
                          </span>
                          <span className="font-medium text-sm text-foreground" data-testid={`text-picker-${run.id}`}>
                            {run.pickerName || <span className="text-muted-foreground italic">Unassigned</span>}
                          </span>
                        </div>
                        <div>
                          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold flex items-center gap-1.5 mb-1">
                            <Users className="w-3 h-3" /> Checker
                          </span>
                          <span className="font-medium text-sm text-foreground" data-testid={`text-checker-${run.id}`}>
                            {run.checkerName || <span className="text-muted-foreground italic">Unassigned</span>}
                          </span>
                        </div>
                      </div>

                      {(run.startTime || run.finishTime) && (
                        <div className="pt-2 border-t border-border/30 flex gap-4 text-xs text-muted-foreground">
                          {run.startTime && (
                            <span>Start: {new Date(run.startTime).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</span>
                          )}
                          {run.finishTime && (
                            <span>Finish: {new Date(run.finishTime).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</span>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
