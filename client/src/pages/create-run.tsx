import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { CalendarIcon, ArrowLeft } from "lucide-react";

import { useCreateRun } from "@/hooks/use-runs";
import { insertRunSchema } from "@shared/schema";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";

const STORAGE_TYPES = [
  { value: "DRY", label: "DRY", color: "text-amber-700" },
  { value: "CHILLER", label: "CHILLER", color: "text-blue-600" },
  { value: "FROZEN", label: "FROZEN", color: "text-cyan-600" },
  { value: "AC", label: "AC", color: "text-violet-600" },
];

const formSchema = insertRunSchema.extend({
  date: z.date(),
  part: z.coerce.number().min(1).max(2),
});

type FormValues = z.infer<typeof formSchema>;

export default function CreateRun() {
  const [, setLocation] = useLocation();
  const createMutation = useCreateRun();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      date: new Date(),
      area: "",
      truckType: "DRY",
      part: 1,
      pickerName: "",
      checkerName: "",
      status: "planned",
    },
  });

  function onSubmit(data: FormValues) {
    const payload = {
      ...data,
      date: format(data.date, "yyyy-MM-dd"),
    };

    createMutation.mutate(payload, {
      onSuccess: () => {
        setLocation("/");
      },
    });
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

      <header>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/")}
          className="mb-4 text-muted-foreground hover:text-foreground"
          data-testid="button-back"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>
        <h1 className="text-3xl font-display font-bold text-foreground">Create New Run</h1>
        <p className="text-muted-foreground mt-2">Schedule a new picking and delivery session.</p>
      </header>

      <Card className="border-border/50 shadow-md bg-white rounded-2xl overflow-hidden">
        <CardHeader className="bg-muted/30 border-b border-border/40 pb-6">
          <CardTitle>Session Details</CardTitle>
          <CardDescription>Fill out the required information to allocate a new run.</CardDescription>
        </CardHeader>
        <CardContent className="p-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel className="font-semibold text-foreground/80">Date</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              data-testid="button-date-picker"
                              className={`rounded-xl h-12 w-full pl-4 text-left font-normal ${!field.value && "text-muted-foreground"}`}
                            >
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="truckType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-semibold text-foreground/80">Storage Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="rounded-xl h-12" data-testid="select-storage-type">
                            <SelectValue placeholder="Select storage type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {STORAGE_TYPES.map((s) => (
                            <SelectItem key={s.value} value={s.value}>
                              <span className={`font-semibold ${s.color}`}>{s.label}</span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="area"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-semibold text-foreground/80">Delivery Area / Route</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. North Sector, Zone B"
                          className="rounded-xl h-12"
                          data-testid="input-area"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>The primary delivery route for this run.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="part"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-semibold text-foreground/80">Part</FormLabel>
                      <Select
                        onValueChange={(val) => field.onChange(parseInt(val))}
                        defaultValue={String(field.value)}
                      >
                        <FormControl>
                          <SelectTrigger className="rounded-xl h-12" data-testid="select-part">
                            <SelectValue placeholder="Select part" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="1">Part 1</SelectItem>
                          <SelectItem value="2">Part 2</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>Picking batch — Part 1 (morning) or Part 2 (afternoon).</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border/40">
                <FormField
                  control={form.control}
                  name="pickerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-semibold text-foreground/80">Picker Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Assign picker"
                          className="rounded-xl h-12"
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
                      <FormLabel className="font-semibold text-foreground/80">Checker Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Assign checker"
                          className="rounded-xl h-12"
                          data-testid="input-checker-name"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="pt-6 flex justify-end gap-4">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl h-12 px-8"
                  onClick={() => setLocation("/")}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="rounded-xl h-12 px-8 font-semibold shadow-md shadow-primary/20 hover:-translate-y-0.5 transition-all"
                  data-testid="button-submit"
                >
                  {createMutation.isPending ? "Creating..." : "Create Run"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
