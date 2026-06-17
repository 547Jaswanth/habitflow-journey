import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@/types";
import { authService } from "@/services/authService";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string, remember?: boolean) => Promise<User>;
  signup: (input: {
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    password: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => void;
}

const Ctx = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(authService.current());
    setLoading(false);
  }, []);

  const value: AuthContextValue = {
    user,
    loading,
    login: async (i, p, r) => {
      const u = await authService.login(i, p, r);
      setUser(u);
      return u;
    },
    signup: async (input) => {
      const u = await authService.signup(input);
      setUser(u);
      return u;
    },
    logout: async () => {
      await authService.logout();
      setUser(null);
    },
    refresh: () => setUser(authService.current()),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used within AuthProvider");
  return v;
}
