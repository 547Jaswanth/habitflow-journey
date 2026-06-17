/**
 * JourneyService — 90-day journeys / challenges / goals.
 * Backend endpoints — see backend_operations.md:
 *   GET    /api/journeys
 *   POST   /api/journeys
 *   PUT    /api/journeys/{id}
 *   DELETE /api/journeys/{id}
 */
import type { HabitJourney } from "@/types";
import { storage, uid } from "@/lib/storage";

const key = (u: string) => `journeys:${u}`;

export const journeyService = {
  list(userId: string): HabitJourney[] {
    return storage.get<HabitJourney[]>(key(userId), []);
  },
  active(userId: string): HabitJourney | undefined {
    return this.list(userId).find((j) => j.status === "active");
  },
  create(userId: string, data: Omit<HabitJourney, "id" | "userId" | "createdAt">): HabitJourney {
    const j: HabitJourney = { id: uid(), userId, createdAt: new Date().toISOString(), ...data };
    const all = this.list(userId);
    all.push(j);
    storage.set(key(userId), all);
    return j;
  },
  update(userId: string, id: string, patch: Partial<HabitJourney>): HabitJourney {
    const all = this.list(userId);
    const idx = all.findIndex((j) => j.id === id);
    if (idx === -1) throw new Error("Journey not found");
    all[idx] = { ...all[idx], ...patch };
    storage.set(key(userId), all);
    return all[idx];
  },
  remove(userId: string, id: string) {
    storage.set(key(userId), this.list(userId).filter((j) => j.id !== id));
  },
};
