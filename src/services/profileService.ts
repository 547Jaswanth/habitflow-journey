/**
 * ProfileService + SettingsService.
 * Backend endpoints — see backend_operations.md:
 *   GET /api/profile, PUT /api/profile
 *   GET /api/settings, PUT /api/settings
 */
import type { UserProfile, UserSettings } from "@/types";
import { storage } from "@/lib/storage";

export const profileService = {
  get(userId: string): UserProfile {
    return storage.get<UserProfile>(`profile:${userId}`, { userId });
  },
  update(userId: string, patch: Partial<UserProfile>): UserProfile {
    const next = { ...this.get(userId), ...patch, userId };
    storage.set(`profile:${userId}`, next);
    return next;
  },
};

export const settingsService = {
  get(userId: string): UserSettings {
    return storage.get<UserSettings>(`settings:${userId}`, {
      userId,
      theme: "system",
      notifications: { dailyReminder: true, goalReminder: true, missedHabit: true, achievements: true },
      privacy: { publicProfile: false },
    });
  },
  update(userId: string, patch: Partial<UserSettings>): UserSettings {
    const next = { ...this.get(userId), ...patch, userId };
    storage.set(`settings:${userId}`, next);
    return next;
  },
};
