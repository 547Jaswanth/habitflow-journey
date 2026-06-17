import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Pause, Play, Trash2, CheckCircle2, Circle, MinusCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/contexts/AuthContext";
import { habitService } from "@/services/habitService";
import { today } from "@/lib/storage";
import type { Habit, HabitCategory, HabitPriority, HabitStatus } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { z } from "zod";

export const Route = createFileRoute("/habits")({
  head: () => ({ meta: [{ title: "Habits — JK HabitFlow" }] }),
  component: () => (
    <AppShell>
      <HabitsPage />
    </AppShell>
  ),
});

const CATEGORIES: HabitCategory[] = [
  "health", "fitness", "learning", "career", "mindfulness", "productivity", "personal", "other",
];

const habitSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).optional(),
  category: z.enum(["health", "fitness", "learning", "career", "mindfulness", "productivity", "personal", "other"]),
  priority: z.enum(["low", "medium", "high"]),
  targetDays: z.number().int().min(1).max(365),
  startDate: z.string(),
  endDate: z.string().optional(),
});

function HabitsPage() {
  const { user } = useAuth();
  if (!user) return null;
  const [habits, setHabits] = useState<Habit[]>(() => habitService.list(user.id));
  const [logsVersion, setLogsVersion] = useState(0);
  const t = today();

  const refresh = () => {
    setHabits(habitService.list(user.id));
    setLogsVersion((v) => v + 1);
  };

  const setStatus = (h: Habit, status: HabitStatus) => {
    habitService.setStatus(user.id, h.id, t, status);
    setLogsVersion((v) => v + 1);
    toast.success(`Marked "${h.name}" as ${status.replace("_", " ")}`);
  };

  const todaysLogs = habitService.logsForDate(user.id, t);
  const statusOf = (h: Habit): HabitStatus =>
    todaysLogs.find((l) => l.habitId === h.id)?.status ?? "no_update";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Habits</h1>
          <p className="text-sm text-muted-foreground">Track every habit, every day.</p>
        </div>
        <HabitDialog
          onSave={(data) => {
            habitService.create(user.id, { ...data, paused: false } as Omit<Habit, "id" | "userId" | "paused" | "createdAt">);
            refresh();
            toast.success("Habit created");
          }}
        />
      </div>

      {habits.length === 0 ? (
        <EmptyState onAdd={() => document.getElementById("add-habit-trigger")?.click()} />
      ) : (
        <div className="grid gap-3" key={logsVersion}>
          <AnimatePresence>
            {habits.map((h, i) => {
              const status = statusOf(h);
              return (
                <motion.div
                  key={h.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex flex-wrap items-center gap-4 rounded-2xl glass p-4 shadow-card"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <StatusOrb status={status} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={"truncate font-medium " + (h.paused ? "text-muted-foreground line-through" : "")}>
                          {h.name}
                        </span>
                        <PriorityBadge p={h.priority} />
                        <Badge variant="outline" className="text-[10px] capitalize">
                          {h.category}
                        </Badge>
                      </div>
                      {h.description && (
                        <div className="truncate text-xs text-muted-foreground">{h.description}</div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <TrackButton active={status === "completed"} tone="success" onClick={() => setStatus(h, "completed")} icon={<CheckCircle2 className="h-4 w-4" />} label="Done" />
                    <TrackButton active={status === "partial"} tone="warning" onClick={() => setStatus(h, "partial")} icon={<MinusCircle className="h-4 w-4" />} label="Partial" />
                    <TrackButton active={status === "not_completed"} tone="destructive" onClick={() => setStatus(h, "not_completed")} icon={<Circle className="h-4 w-4" />} label="Miss" />
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        h.paused ? habitService.resume(user.id, h.id) : habitService.pause(user.id, h.id);
                        refresh();
                      }}
                      aria-label={h.paused ? "Resume" : "Pause"}
                    >
                      {h.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        if (confirm(`Delete "${h.name}"? This removes all its logs.`)) {
                          habitService.remove(user.id, h.id);
                          refresh();
                          toast.success("Habit deleted");
                        }
                      }}
                      aria-label="Delete"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

function PriorityBadge({ p }: { p: HabitPriority }) {
  const cls =
    p === "high"
      ? "bg-destructive/10 text-destructive border-destructive/30"
      : p === "medium"
        ? "bg-warning/15 text-warning border-warning/30"
        : "bg-info/10 text-info border-info/30";
  return <Badge variant="outline" className={"text-[10px] capitalize " + cls}>{p}</Badge>;
}

function StatusOrb({ status }: { status: HabitStatus }) {
  const map: Record<HabitStatus, string> = {
    completed: "bg-success",
    partial: "bg-warning",
    not_completed: "bg-destructive",
    no_update: "bg-muted",
  };
  return <span className={"h-3 w-3 shrink-0 rounded-full " + map[status]} />;
}

function TrackButton({
  active,
  tone,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  tone: "success" | "warning" | "destructive";
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  const base =
    tone === "success" ? "text-success border-success/30 hover:bg-success/10"
    : tone === "warning" ? "text-warning border-warning/30 hover:bg-warning/10"
    : "text-destructive border-destructive/30 hover:bg-destructive/10";
  const activeCls =
    tone === "success" ? "bg-success text-success-foreground border-success"
    : tone === "warning" ? "bg-warning text-warning-foreground border-warning"
    : "bg-destructive text-destructive-foreground border-destructive";
  return (
    <button
      onClick={onClick}
      className={"flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all " + (active ? activeCls : base)}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="rounded-3xl glass p-12 text-center shadow-card"
    >
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl gradient-primary shadow-glow">
        <Plus className="h-8 w-8 text-primary-foreground" />
      </div>
      <h3 className="font-display text-xl font-semibold">No habits yet</h3>
      <p className="mt-2 text-sm text-muted-foreground">
        Start your journey by adding habits like "Wake up at 5AM", "Gym", "DSA Practice".
      </p>
      <Button onClick={onAdd} className="mt-5 gradient-primary text-primary-foreground shadow-glow">
        Create your first habit
      </Button>
    </motion.div>
  );
}

function HabitDialog({ onSave }: { onSave: (data: z.infer<typeof habitSchema>) => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "health" as HabitCategory,
    priority: "medium" as HabitPriority,
    targetDays: 90,
    startDate: today(),
    endDate: "",
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button id="add-habit-trigger" className="gradient-primary text-primary-foreground shadow-glow">
          <Plus className="mr-1 h-4 w-4" />
          New habit
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New habit</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = habitSchema.safeParse({
              ...form,
              targetDays: Number(form.targetDays),
              endDate: form.endDate || undefined,
              description: form.description || undefined,
            });
            if (!parsed.success) {
              toast.error(parsed.error.issues[0].message);
              return;
            }
            onSave(parsed.data);
            setOpen(false);
            setForm({ ...form, name: "", description: "" });
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Read 30 minutes" maxLength={80} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="desc">Description</Label>
            <Textarea id="desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} maxLength={500} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v as HabitCategory })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as HabitPriority })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="td">Target days</Label>
              <Input id="td" type="number" min={1} max={365} value={form.targetDays} onChange={(e) => setForm({ ...form, targetDays: Number(e.target.value) })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sd">Start</Label>
              <Input id="sd" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed">End</Label>
              <Input id="ed" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" className="gradient-primary text-primary-foreground">Create habit</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
