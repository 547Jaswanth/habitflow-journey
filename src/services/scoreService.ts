/**
 * ScoreService — derives scores, streaks, consistency %, focus %.
 * Pure functions over logs/habits. Backend should mirror this logic in Java
 * (see backend_operations.md scoring section).
 */
import type { DailyHabitLog, Habit, DailyScore, HabitStatus } from "@/types";
import { addDays, today } from "@/lib/storage";

const POINTS: Record<HabitStatus, number> = {
  completed: 100,
  partial: 50,
  not_completed: 0,
  no_update: 0,
};

export const scoreService = {
  dailyScore(habits: Habit[], logs: DailyHabitLog[], date: string): DailyScore {
    const active = habits.filter((h) => !h.paused && h.startDate <= date);
    const dayLogs = logs.filter((l) => l.date === date);
    let score = 0,
      completed = 0,
      partial = 0,
      missed = 0;
    for (const h of active) {
      const l = dayLogs.find((x) => x.habitId === h.id);
      const status: HabitStatus = l?.status ?? "no_update";
      score += POINTS[status];
      if (status === "completed") completed++;
      else if (status === "partial") partial++;
      else if (status === "not_completed") missed++;
    }
    const total = active.length;
    return {
      date,
      score: total ? Math.round(score / total) : 0,
      completed,
      partial,
      missed,
      total,
    };
  },

  range(habits: Habit[], logs: DailyHabitLog[], from: string, to: string): DailyScore[] {
    const out: DailyScore[] = [];
    let d = from;
    while (d <= to) {
      out.push(this.dailyScore(habits, logs, d));
      d = addDays(d, 1);
    }
    return out;
  },

  streak(habits: Habit[], logs: DailyHabitLog[]): number {
    let s = 0;
    let d = today();
    while (true) {
      const day = this.dailyScore(habits, logs, d);
      if (day.total === 0) break;
      if (day.completed + day.partial >= Math.ceil(day.total / 2)) {
        s++;
        d = addDays(d, -1);
      } else break;
      if (s > 365) break;
    }
    return s;
  },

  consistency(scores: DailyScore[]): number {
    const tracked = scores.filter((s) => s.total > 0);
    if (!tracked.length) return 0;
    const days = tracked.filter((s) => s.completed + s.partial > 0).length;
    return Math.round((days / tracked.length) * 100);
  },

  focus(scores: DailyScore[]): number {
    const tracked = scores.filter((s) => s.total > 0);
    if (!tracked.length) return 0;
    const avg = tracked.reduce((sum, s) => sum + s.score, 0) / tracked.length;
    return Math.round(avg);
  },

  completionPct(scores: DailyScore[]): number {
    const totals = scores.reduce(
      (acc, s) => {
        acc.done += s.completed;
        acc.all += s.total;
        return acc;
      },
      { done: 0, all: 0 },
    );
    return totals.all ? Math.round((totals.done / totals.all) * 100) : 0;
  },
};
