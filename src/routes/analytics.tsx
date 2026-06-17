import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/contexts/AuthContext";
import { habitService } from "@/services/habitService";
import { scoreService } from "@/services/scoreService";
import { addDays, today } from "@/lib/storage";

export const Route = createFileRoute("/analytics")({
  head: () => ({ meta: [{ title: "Analytics — JK HabitFlow" }] }),
  component: () => (
    <AppShell>
      <AnalyticsPage />
    </AppShell>
  ),
});

const PIE = ["oklch(0.72 0.16 155)", "oklch(0.82 0.16 85)", "oklch(0.62 0.23 27)", "oklch(0.7 0.04 260)"];
const CAT_COLORS = ["oklch(0.72 0.2 45)", "oklch(0.62 0.18 250)", "oklch(0.7 0.16 155)", "oklch(0.82 0.16 85)", "oklch(0.55 0.22 320)"];

function AnalyticsPage() {
  const { user } = useAuth();
  if (!user) return null;

  const { week, month, statusPie, byCategory } = useMemo(() => {
    const habits = habitService.list(user.id);
    const logs = habitService.logs(user.id);
    const t = today();
    const week = scoreService.range(habits, logs, addDays(t, -6), t).map((s) => ({ ...s, day: s.date.slice(5) }));
    const month = scoreService.range(habits, logs, addDays(t, -29), t).map((s) => ({ ...s, day: s.date.slice(5) }));
    const totals = month.reduce(
      (a, s) => {
        a.completed += s.completed;
        a.partial += s.partial;
        a.missed += s.missed;
        a.empty += Math.max(0, s.total - s.completed - s.partial - s.missed);
        return a;
      },
      { completed: 0, partial: 0, missed: 0, empty: 0 },
    );
    const statusPie = [
      { name: "Completed", value: totals.completed },
      { name: "Partial", value: totals.partial },
      { name: "Missed", value: totals.missed },
      { name: "No update", value: totals.empty },
    ].filter((x) => x.value > 0);

    const catMap = new Map<string, number>();
    for (const h of habits) catMap.set(h.category, (catMap.get(h.category) ?? 0) + 1);
    const byCategory = [...catMap.entries()].map(([name, value]) => ({ name, value }));
    return { week, month, statusPie, byCategory };
  }, [user.id]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Analytics</h1>
        <p className="text-sm text-muted-foreground">Understand your patterns and double down.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Daily trend (7 days)" delay={0}>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={week}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="day" stroke="var(--color-muted-foreground)" fontSize={11} />
              <YAxis stroke="var(--color-muted-foreground)" fontSize={11} domain={[0, 100]} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="score" stroke="var(--color-primary)" strokeWidth={3} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Weekly trend (last 4 weeks)" delay={0.05}>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={aggregateByWeek(month)}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="week" stroke="var(--color-muted-foreground)" fontSize={11} />
              <YAxis stroke="var(--color-muted-foreground)" fontSize={11} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="score" fill="var(--color-info)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Monthly trend (30 days)" delay={0.1}>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={month}>
              <defs>
                <linearGradient id="areaG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="oklch(0.7 0.16 155)" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="oklch(0.7 0.16 155)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="day" stroke="var(--color-muted-foreground)" fontSize={11} />
              <YAxis stroke="var(--color-muted-foreground)" fontSize={11} domain={[0, 100]} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="score" stroke="var(--color-success)" strokeWidth={2} fill="url(#areaG)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Status distribution" delay={0.15}>
          {statusPie.length === 0 ? (
            <Empty>No tracking data yet.</Empty>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={statusPie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                  {statusPie.map((_, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Category distribution" delay={0.2} className="lg:col-span-2">
          {byCategory.length === 0 ? (
            <Empty>Add habits to see categories.</Empty>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={byCategory} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis type="number" stroke="var(--color-muted-foreground)" fontSize={11} />
                <YAxis type="category" dataKey="name" stroke="var(--color-muted-foreground)" fontSize={11} width={90} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="value" radius={[0, 8, 8, 0]}>
                  {byCategory.map((_, i) => <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </div>
  );
}

const tooltipStyle = {
  background: "var(--color-popover)",
  border: "1px solid var(--color-border)",
  borderRadius: 8,
  fontSize: 12,
};

function ChartCard({ title, children, delay = 0, className = "" }: { title: string; children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className={"rounded-2xl glass p-6 shadow-card " + className}
    >
      <h3 className="mb-3 font-display text-base font-semibold">{title}</h3>
      {children}
    </motion.div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">{children}</div>;
}

function aggregateByWeek(month: { day: string; score: number }[]) {
  const weeks: { week: string; score: number; n: number }[] = [];
  month.forEach((d, i) => {
    const wi = Math.floor(i / 7);
    weeks[wi] ??= { week: `W${wi + 1}`, score: 0, n: 0 };
    weeks[wi].score += d.score;
    weeks[wi].n += 1;
  });
  return weeks.map((w) => ({ week: w.week, score: Math.round(w.score / w.n) }));
}
