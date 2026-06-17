/**
 * HabitService — mock CRUD + daily tracking.
 * Backend endpoints expected — see backend_operations.md:
 *   GET    /api/habits
 *   POST   /api/habits
 *   PUT    /api/habits/{id}
 *   DELETE /api/habits/{id}
 *   POST   /api/habits/{id}/pause
 *   POST   /api/habits/{id}/resume
 *   GET    /api/habit-logs?from=&to=
 *   PUT    /api/habit-logs   (upsert {habitId, date, status})
 *   POST   /api/habit-logs/auto-close  (cron 23:59)
 */
import type { Habit, DailyHabitLog, HabitStatus } from "@/types";
import { storage, uid, today } from "@/lib/storage";

const habitsKey = (uId: string) => `habits:${uId}`;
const logsKey = (uId: string) => `logs:${uId}`;

export const habitService = {
  list(userId: string): Habit[] {
    return storage.get<Habit[]>(habitsKey(userId), []);
  },

  create(userId: string, data: Omit<Habit, "id" | "userId" | "paused" | "createdAt">): Habit {
    const habit: Habit = {
      id: uid(),
      userId,
      paused: false,
      createdAt: new Date().toISOString(),
      ...data,
    };
    const all = this.list(userId);
    all.push(habit);
    storage.set(habitsKey(userId), all);
    return habit;
  },

  update(userId: string, id: string, patch: Partial<Habit>): Habit {
    const all = this.list(userId);
    const idx = all.findIndex((h) => h.id === id);
    if (idx === -1) throw new Error("Habit not found");
    all[idx] = { ...all[idx], ...patch };
    storage.set(habitsKey(userId), all);
    return all[idx];
  },

  remove(userId: string, id: string): void {
    storage.set(habitsKey(userId), this.list(userId).filter((h) => h.id !== id));
    storage.set(
      logsKey(userId),
      this.logs(userId).filter((l) => l.habitId !== id),
    );
  },

  pause(userId: string, id: string) {
    return this.update(userId, id, { paused: true });
  },
  resume(userId: string, id: string) {
    return this.update(userId, id, { paused: false });
  },

  logs(userId: string): DailyHabitLog[] {
    return storage.get<DailyHabitLog[]>(logsKey(userId), []);
  },

  logsForDate(userId: string, date: string): DailyHabitLog[] {
    return this.logs(userId).filter((l) => l.date === date);
  },

  setStatus(userId: string, habitId: string, date: string, status: HabitStatus, note?: string): DailyHabitLog {
    const all = this.logs(userId);
    const idx = all.findIndex((l) => l.habitId === habitId && l.date === date);
    const log: DailyHabitLog = {
      id: idx >= 0 ? all[idx].id : uid(),
      userId,
      habitId,
      date,
      status,
      note,
      updatedAt: new Date().toISOString(),
    };
    if (idx >= 0) all[idx] = log;
    else all.push(log);
    storage.set(logsKey(userId), all);
    return log;
  },

  /**
   * Auto-close: any active habit without a log for `date` becomes not_completed.
   * Server should run this at 23:59 user-local; here we run on-demand at app load.
   */
  autoClose(userId: string, date = today()) {
    const habits = this.list(userId).filter((h) => !h.paused && h.startDate <= date);
    const logs = this.logs(userId);
    let changed = false;
    for (const h of habits) {
      const existing = logs.find((l) => l.habitId === h.id && l.date === date);
      if (!existing) {
        logs.push({
          id: uid(),
          userId,
          habitId: h.id,
          date,
          status: "not_completed",
          updatedAt: new Date().toISOString(),
        });
        changed = true;
      }
    }
    if (changed) storage.set(logsKey(userId), logs);
  },
};
