/**
 * AuthService — mock implementation backed by localStorage.
 * Backend (Spring Boot) endpoints expected — see backend_operations.md:
 *   POST /api/auth/signup
 *   POST /api/auth/login
 *   POST /api/auth/logout
 *   POST /api/auth/forgot-password
 *   POST /api/auth/reset-password
 */
import type { User, UserProfile, UserSettings, HabitJourney } from "@/types";
import { storage, uid, today, addDays } from "@/lib/storage";

interface SignupInput {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
}

interface StoredUser extends User {
  passwordHash: string;
}

const USERS_KEY = "users";
const SESSION_KEY = "session";

const hash = (s: string) => btoa(unescape(encodeURIComponent(s))).split("").reverse().join("");

export const authService = {
  async signup(input: SignupInput): Promise<User> {
    const users = storage.get<StoredUser[]>(USERS_KEY, []);
    if (users.some((u) => u.email.toLowerCase() === input.email.toLowerCase()))
      throw new Error("Email already registered");
    if (users.some((u) => u.username.toLowerCase() === input.username.toLowerCase()))
      throw new Error("Username already taken");

    const user: StoredUser = {
      id: uid(),
      firstName: input.firstName,
      lastName: input.lastName,
      username: input.username,
      email: input.email,
      createdAt: new Date().toISOString(),
      passwordHash: hash(input.password),
    };
    users.push(user);
    storage.set(USERS_KEY, users);

    // Auto-create profile, settings, empty journey
    const profile: UserProfile = { userId: user.id };
    const settings: UserSettings = {
      userId: user.id,
      theme: "system",
      notifications: { dailyReminder: true, goalReminder: true, missedHabit: true, achievements: true },
      privacy: { publicProfile: false },
    };
    const journey: HabitJourney = {
      id: uid(),
      userId: user.id,
      title: "My 90-Day Journey",
      description: "Build consistency, one day at a time.",
      startDate: today(),
      endDate: addDays(today(), 89),
      status: "active",
      createdAt: new Date().toISOString(),
    };
    storage.set(`profile:${user.id}`, profile);
    storage.set(`settings:${user.id}`, settings);
    storage.set(`journeys:${user.id}`, [journey]);

    storage.set(SESSION_KEY, { userId: user.id });
    const { passwordHash, ...publicUser } = user;
    return publicUser;
  },

  async login(identifier: string, password: string, _remember = false): Promise<User> {
    const users = storage.get<StoredUser[]>(USERS_KEY, []);
    const u = users.find(
      (x) =>
        x.email.toLowerCase() === identifier.toLowerCase() ||
        x.username.toLowerCase() === identifier.toLowerCase(),
    );
    if (!u || u.passwordHash !== hash(password)) throw new Error("Invalid credentials");
    storage.set(SESSION_KEY, { userId: u.id });
    const { passwordHash, ...publicUser } = u;
    return publicUser;
  },

  async logout(): Promise<void> {
    storage.remove(SESSION_KEY);
  },

  current(): User | null {
    const session = storage.get<{ userId: string } | null>(SESSION_KEY, null);
    if (!session) return null;
    const users = storage.get<StoredUser[]>(USERS_KEY, []);
    const u = users.find((x) => x.id === session.userId);
    if (!u) return null;
    const { passwordHash, ...publicUser } = u;
    return publicUser;
  },

  async forgotPassword(email: string): Promise<void> {
    // Mock — backend will email reset link
    const users = storage.get<StoredUser[]>(USERS_KEY, []);
    if (!users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      throw new Error("Email not found");
    }
  },
};
