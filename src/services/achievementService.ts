/**
 * AchievementService — evaluates streak badges.
 * Backend endpoints — see backend_operations.md:
 *   GET  /api/achievements
 *   POST /api/achievements/evaluate
 */
import type { Achievement } from "@/types";
import { storage, uid } from "@/lib/storage";

const BADGES = [
  { code: "STREAK_3", title: "Spark", description: "3-day streak", threshold: 3 },
  { code: "STREAK_7", title: "Igniter", description: "7-day streak", threshold: 7 },
  { code: "STREAK_30", title: "Builder", description: "30-day streak", threshold: 30 },
  { code: "STREAK_60", title: "Achiever", description: "60-day streak", threshold: 60 },
  { code: "STREAK_90", title: "Legend", description: "90-day streak", threshold: 90 },
] as const;

const key = (u: string) => `achievements:${u}`;

export const achievementService = {
  list(userId: string): Achievement[] {
    return storage.get<Achievement[]>(key(userId), []);
  },
  evaluate(userId: string, streak: number): Achievement[] {
    const existing = this.list(userId);
    const next = [...existing];
    let added = false;
    for (const b of BADGES) {
      if (streak >= b.threshold && !existing.some((a) => a.code === b.code)) {
        next.push({
          id: uid(),
          userId,
          code: b.code,
          title: b.title,
          description: b.description,
          unlockedAt: new Date().toISOString(),
        });
        added = true;
      }
    }
    if (added) storage.set(key(userId), next);
    return next;
  },
  catalog: BADGES,
};
