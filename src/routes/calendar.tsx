import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/contexts/AuthContext";
import { habitService } from "@/services/habitService";
import { journeyService } from "@/services/journeyService";
import { scoreService } from "@/services/scoreService";
import { addDays, today } from "@/lib/storage";
import type { HabitStatus } from "@/types";

export const Route = createFileRoute("/calendar")({
  head: () => ({ meta: [{ title: "Calendar — JK HabitFlow" }] }),
  component: () => (
    <AppShell>
      <CalendarPage />
    </AppShell>
  ),
});

function CalendarPage() {
  const { user } = useAuth();
  if (!user) return null;
  const [selected, setSelected] = useState<string>(today());

  const data = useMemo(() => {
    const habits = habitService.list(user.id);
    const logs = habitService.logs(user.id);
    const j = journeyService.active(user.id);
    const start = j?.startDate ?? addDays(today(), -89);
    const end = j?.endDate ?? today();
    const days: { date: string; status: HabitStatus }[] = [];
    let d = start;
    while (d <= end) {
      const day = scoreService.dailyScore(habits, logs, d);
      let s: HabitStatus = "no_update";
      if (day.total > 0) {
        if (day.completed === day.total) s = "completed";
        else if (day.completed + day.partial > 0) s = "partial";
        else if (day.missed > 0) s = "not_completed";
      }
      days.push({ date: d, status: s });
      d = addDays(d, 1);
    }
    return { habits, logs, days, start, end };
  }, [user.id]);

  const dayLogs = habitService.logsForDate(user.id, selected);
  const dayScore = scoreService.dailyScore(data.habits, data.logs, selected);

  const statusBg: Record<HabitStatus, string> = {
    completed: "bg-success",
    partial: "bg-warning",
    not_completed: "bg-destructive",
    no_update: "bg-muted",
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">90-Day Calendar</h1>
        <p className="text-sm text-muted-foreground">Every dot is a day of your journey.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl glass p-6 shadow-card lg:col-span-2"
        >
          <div className="mb-4 flex items-center justify-between text-xs text-muted-foreground">
            <span>{data.start}</span>
            <Legend />
            <span>{data.end}</span>
          </div>
          <div className="grid grid-cols-10 gap-2 sm:grid-cols-15 md:grid-cols-[repeat(15,minmax(0,1fr))]">
            {data.days.map((d, i) => (
              <motion.button
                key={d.date}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.005 }}
                onClick={() => setSelected(d.date)}
                className={
                  "group relative aspect-square rounded-lg transition-all hover:scale-110 " +
                  statusBg[d.status] +
                  (selected === d.date ? " ring-2 ring-primary ring-offset-2 ring-offset-background" : "")
                }
                aria-label={d.date}
              >
                <span className="pointer-events-none absolute -top-8 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded bg-popover px-2 py-1 text-[10px] text-popover-foreground shadow group-hover:block">
                  {d.date}
                </span>
              </motion.button>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl glass p-6 shadow-card"
        >
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Selected day</div>
          <div className="mt-1 font-display text-2xl font-bold">{selected}</div>
          <div className="mt-4 flex items-center justify-between rounded-xl bg-muted/50 p-3">
            <div>
              <div className="text-xs text-muted-foreground">Score</div>
              <div className="font-display text-2xl font-bold">{dayScore.score}</div>
            </div>
            <div className="text-right text-xs">
              <div className="text-success">✓ {dayScore.completed} done</div>
              <div className="text-warning">~ {dayScore.partial} partial</div>
              <div className="text-destructive">✗ {dayScore.missed} missed</div>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            {data.habits.length === 0 && (
              <div className="text-sm text-muted-foreground">No habits to display.</div>
            )}
            {data.habits.map((h) => {
              const log = dayLogs.find((l) => l.habitId === h.id);
              const status = log?.status ?? "no_update";
              return (
                <div key={h.id} className="flex items-center justify-between rounded-lg bg-card/60 px-3 py-2 text-sm">
                  <span className="truncate">{h.name}</span>
                  <span className={"h-2.5 w-2.5 rounded-full " + statusBg[status]} />
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function Legend() {
  return (
    <div className="flex items-center gap-3 text-xs">
      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-success" />Done</span>
      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-warning" />Partial</span>
      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-destructive" />Miss</span>
      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-muted" />—</span>
    </div>
  );
}
