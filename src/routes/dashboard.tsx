import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  Flame,
  CheckCircle2,
  Clock,
  XCircle,
  Trophy,
  Target,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { StatCard, ProgressRing } from "@/components/ui/stat-card";
import { useAuth } from "@/contexts/AuthContext";
import { habitService } from "@/services/habitService";
import { scoreService } from "@/services/scoreService";
import { journeyService } from "@/services/journeyService";
import { achievementService } from "@/services/achievementService";
import { today, addDays } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — JK HabitFlow" }] }),
  component: () => (
    <AppShell>
      <Dashboard />
    </AppShell>
  ),
});

function Dashboard() {
  const { user } = useAuth();
  if (!user) return null;

  const data = useMemo(() => {
    const habits = habitService.list(user.id);
    const logs = habitService.logs(user.id);
    const journey = journeyService.active(user.id);
    const t = today();
    const todayScore = scoreService.dailyScore(habits, logs, t);
    const week = scoreService.range(habits, logs, addDays(t, -6), t);
    const month = scoreService.range(habits, logs, addDays(t, -29), t);
    const journeyRange = journey ? scoreService.range(habits, logs, journey.startDate, journey.endDate) : [];
    const streak = scoreService.streak(habits, logs);
    const achievements = achievementService.evaluate(user.id, streak);
    return {
      habits,
      todayScore,
      week,
      month,
      journeyRange,
      streak,
      achievements,
      consistency: scoreService.consistency(month),
      focus: scoreService.focus(month),
      completion: scoreService.completionPct(journeyRange.length ? journeyRange : month),
    };
  }, [user.id]);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  })();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Hero greeting */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl gradient-hero p-6 text-primary-foreground shadow-glow lg:p-8"
      >
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div>
            <div className="text-sm opacity-90">{greeting},</div>
            <h1 className="mt-1 font-display text-3xl font-bold lg:text-4xl">
              {user.firstName} 👋
            </h1>
            <p className="mt-2 max-w-xl text-sm opacity-90">
              {data.habits.length === 0
                ? "Let's add your first habit and start your 90-day journey."
                : `${data.todayScore.completed}/${data.todayScore.total} habits completed today · keep the streak alive.`}
            </p>
            <div className="mt-4 flex gap-2">
              <Link to="/habits">
                <Button variant="secondary">Manage habits</Button>
              </Link>
              <Link to="/calendar">
                <Button variant="outline" className="border-white/30 bg-white/10 text-primary-foreground hover:bg-white/20">
                  View calendar
                </Button>
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <ProgressRing value={data.todayScore.score} size={130} stroke={12} sublabel="Today" />
          </div>
        </div>
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-10 -left-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
      </motion.div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Current streak"
          value={`${data.streak}d`}
          hint="Keep showing up"
          icon={<Flame className="h-5 w-5" />}
          tone="primary"
          delay={0.05}
        />
        <StatCard
          label="Consistency"
          value={`${data.consistency}%`}
          hint="Last 30 days"
          icon={<Target className="h-5 w-5" />}
          tone="info"
          delay={0.1}
        />
        <StatCard
          label="Focus score"
          value={data.focus}
          hint="Avg daily score / 100"
          icon={<TrendingUp className="h-5 w-5" />}
          tone="success"
          delay={0.15}
        />
        <StatCard
          label="90-day completion"
          value={`${data.completion}%`}
          hint="Your active journey"
          icon={<Trophy className="h-5 w-5" />}
          tone="warning"
          delay={0.2}
        />
      </div>

      {/* Today summary + trend */}
      <div className="grid gap-4 lg:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-2xl glass p-6 shadow-card"
        >
          <h3 className="font-display text-lg font-semibold">Today's tasks</h3>
          <div className="mt-4 space-y-3">
            <SummaryRow icon={<CheckCircle2 className="h-4 w-4 text-success" />} label="Completed" value={data.todayScore.completed} />
            <SummaryRow icon={<Clock className="h-4 w-4 text-warning" />} label="Partial" value={data.todayScore.partial} />
            <SummaryRow icon={<XCircle className="h-4 w-4 text-destructive" />} label="Missed" value={data.todayScore.missed} />
            <SummaryRow
              icon={<Target className="h-4 w-4 text-muted-foreground" />}
              label="Pending"
              value={Math.max(0, data.todayScore.total - data.todayScore.completed - data.todayScore.partial - data.todayScore.missed)}
            />
          </div>
          <Link to="/habits" className="mt-5 block">
            <Button className="w-full gradient-primary text-primary-foreground">Track today's habits</Button>
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="rounded-2xl glass p-6 shadow-card lg:col-span-2"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold">7-day trend</h3>
            <span className="text-xs text-muted-foreground">Daily score</span>
          </div>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.week.map((s) => ({ ...s, day: s.date.slice(5) }))}>
                <defs>
                  <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="oklch(0.72 0.2 45)" />
                    <stop offset="100%" stopColor="oklch(0.6 0.2 280)" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="day" stroke="var(--color-muted-foreground)" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="var(--color-muted-foreground)" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Line type="monotone" dataKey="score" stroke="url(#lineGrad)" strokeWidth={3} dot={{ r: 4, fill: "var(--color-primary)" }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Achievements */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="rounded-2xl glass p-6 shadow-card"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold">Achievements</h3>
          <Link to="/achievements" className="text-xs text-primary hover:underline">
            View all
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          {achievementService.catalog.map((b) => {
            const unlocked = data.achievements.some((a) => a.code === b.code);
            return (
              <div
                key={b.code}
                className={
                  "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs " +
                  (unlocked
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border bg-muted text-muted-foreground")
                }
              >
                <Trophy className="h-3.5 w-3.5" />
                {b.title} · {b.threshold}d
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}

function SummaryRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2">
      <div className="flex items-center gap-2 text-sm">
        {icon}
        {label}
      </div>
      <div className="font-display font-semibold">{value}</div>
    </div>
  );
}
