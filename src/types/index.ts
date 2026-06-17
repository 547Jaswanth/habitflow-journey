export type UUID = string;

export type HabitStatus = "completed" | "partial" | "not_completed" | "no_update";
export type HabitPriority = "low" | "medium" | "high";
export type HabitCategory =
  | "health"
  | "fitness"
  | "learning"
  | "career"
  | "mindfulness"
  | "productivity"
  | "personal"
  | "other";

export interface User {
  id: UUID;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  createdAt: string;
}

export interface UserProfile {
  userId: UUID;
  avatarUrl?: string;
  mobile?: string;
  gender?: "male" | "female" | "other" | "prefer_not_say";
  dob?: string;
  occupation?: string;
  bio?: string;
}

export interface UserSettings {
  userId: UUID;
  theme: "light" | "dark" | "system";
  notifications: {
    dailyReminder: boolean;
    goalReminder: boolean;
    missedHabit: boolean;
    achievements: boolean;
  };
  privacy: {
    publicProfile: boolean;
  };
}

export interface HabitJourney {
  id: UUID;
  userId: UUID;
  title: string;
  description?: string;
  startDate: string; // ISO date (yyyy-mm-dd)
  endDate: string;
  status: "active" | "completed" | "cancelled";
  createdAt: string;
}

export interface Habit {
  id: UUID;
  userId: UUID;
  journeyId?: UUID;
  name: string;
  description?: string;
  category: HabitCategory;
  priority: HabitPriority;
  targetDays: number;
  startDate: string;
  endDate?: string;
  paused: boolean;
  createdAt: string;
}

export interface DailyHabitLog {
  id: UUID;
  userId: UUID;
  habitId: UUID;
  date: string; // yyyy-mm-dd
  status: HabitStatus;
  note?: string;
  updatedAt: string;
}

export interface Achievement {
  id: UUID;
  userId: UUID;
  code: string;
  title: string;
  description: string;
  unlockedAt: string;
}

export interface DailyScore {
  date: string;
  score: number;
  completed: number;
  partial: number;
  missed: number;
  total: number;
}
