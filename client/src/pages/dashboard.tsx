import { useTodayRuns } from "@/hooks/use-runs";
import { useQueueStatus } from "@/hooks/use-orders";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, Clock, Truck, Users, LayoutList } from "lucide-react";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { data: runs, isLoading: isRunsLoading, error: runsError } = useTodayRuns();
  const { data: queue, isLoading: isQueueLoading, error: queueError } = useQueueStatus();

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      <header>
        <h1 className="text-3xl font-display font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-2">Today's operational overview and queue status.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Queue Status Card */}
        <Card className="col-span-1 border-border/50 shadow-sm overflow-hidden relative group bg-white">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-10 -mt-10 transition-transform group-hover:scale-110 duration-700" />
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <LayoutList className="w-4 h-4" />
              Queue Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isQueueLoading ? (
              <Skeleton className="h-16 w-24 rounded-lg mt-2" />
            ) : queueError ? (
              <div className="flex items-center text-destructive gap-2 mt-4">
                <AlertCircle className="w-5 h-5" />
                <span className="font-medium">Failed to load</span>
              </div>
            ) : (
              <div className="mt-2 flex items-baseline gap-3">
                <span className="text-6xl font-display font-bold text-foreground tracking-tighter">
                  {queue?.pendingCount || 0}
                </span>
                <span className="text-muted-foreground font-medium">orders pending</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Info Card / Stats summary could go here */}
        <Card className="col-span-1 md:col-span-2 border-border/50 shadow-sm bg-gradient-to-br from-primary to-primary/90 text-primary-foreground">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-primary-foreground/80 flex items-center gap-2">
              <Truck className="w-4 h-4" />
              Active Operations
            </CardTitle>
          </CardHeader>
          <CardContent className="flex h-[calc(100%-4rem)] items-center">
            {isRunsLoading ? (
              <Skeleton className="h-10 w-48 bg-primary-foreground/20 rounded-lg" />
            ) : (
              <div className="flex items-center gap-8 w-full">
                <div>
                  <div className="text-4xl font-display font-bold">{runs?.length || 0}</div>
                  <div className="text-primary-foreground/80 font-medium mt-1">Runs Scheduled</div>
                </div>
                <div className="w-px h-12 bg-primary-foreground/20" />
                <div>
                  <div className="text-4xl font-display font-bold">
                    {runs?.filter(r => r.status === 'active').length || 0}
                  </div>
                  <div className="text-primary-foreground/80 font-medium mt-1">Currently Active</div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-display font-bold flex items-center gap-2">
            <Clock className="w-5 h-5 text-muted-foreground" />
            Today's Runs
          </h2>
        </div>

        {isRunsLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : runsError ? (
          <div className="p-8 text-center border border-dashed rounded-2xl bg-destructive/5 text-destructive">
            <AlertCircle className="w-8 h-8 mx-auto mb-3" />
            <p className="font-medium">Failed to load today's runs.</p>
          </div>
        ) : runs?.length === 0 ? (
          <div className="p-16 text-center border border-dashed border-border/60 rounded-2xl bg-white shadow-sm">
            <div className="bg-muted w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Truck className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-bold text-foreground">No runs planned today</h3>
            <p className="text-muted-foreground mt-2 max-w-sm mx-auto">
              There are no active or planned delivery runs for today. Navigate to 'Create Run' to start a new session.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {runs?.map((run, index) => (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                key={run.id}
              >
                <Card className="hover:shadow-md transition-shadow duration-300 border-border/50 bg-white">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <span className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Area</span>
                        <h3 className="text-2xl font-display font-bold mt-1">{run.area}</h3>
                      </div>
                      <Badge 
                        variant={run.status === 'active' ? 'default' : run.status === 'completed' ? 'secondary' : 'outline'}
                        className="px-3 py-1 text-xs font-semibold rounded-full"
                      >
                        {run.status}
                      </Badge>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between py-3 border-y border-border/40">
                        <span className="text-sm text-muted-foreground flex items-center gap-2">
                          <Truck className="w-4 h-4" /> Storage
                        </span>
                        <Badge variant="outline" className={`font-semibold bg-white ${run.truckType === 'Chilled' ? 'text-blue-600 border-blue-200 bg-blue-50' : 'text-amber-600 border-amber-200 bg-amber-50'}`}>
                          {run.truckType}
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 pt-2">
                        <div>
                          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold flex items-center gap-1.5 mb-1">
                            <Users className="w-3.5 h-3.5" /> Picker
                          </span>
                          <span className="font-medium text-foreground">{run.pickerName}</span>
                        </div>
                        <div>
                          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold flex items-center gap-1.5 mb-1">
                            <Users className="w-3.5 h-3.5" /> Checker
                          </span>
                          <span className="font-medium text-foreground">{run.checkerName}</span>
                        </div>
                      </div>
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
