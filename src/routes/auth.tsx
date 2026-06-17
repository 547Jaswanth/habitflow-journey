import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { Flame } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { z } from "zod";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — JK HabitFlow" },
      { name: "description", content: "Sign in or create your JK HabitFlow account." },
    ],
  }),
  validateSearch: (s: Record<string, unknown>) => ({
    mode: (s.mode as string) === "signup" ? "signup" : "login",
  }),
  component: AuthPage,
});

const signupSchema = z
  .object({
    firstName: z.string().trim().min(1, "Required").max(50),
    lastName: z.string().trim().min(1, "Required").max(50),
    username: z.string().trim().min(3, "Min 3 chars").max(30).regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers, _"),
    email: z.string().trim().email().max(255),
    password: z
      .string()
      .min(8, "Min 8 chars")
      .regex(/[A-Z]/, "Need uppercase")
      .regex(/[0-9]/, "Need number"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords don't match" });

function AuthPage() {
  const { login, signup } = useAuth();
  const router = useRouter();
  const { mode } = Route.useSearch();
  const [tab, setTab] = useState(mode);

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-10">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 -right-20 h-96 w-96 rounded-full bg-primary/25 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-info/20 blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md rounded-3xl glass p-8 shadow-card"
      >
        <div className="mb-6 flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-primary shadow-glow">
            <Flame className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <div className="font-display text-lg font-bold">
              JK <span className="text-gradient">HabitFlow</span>
            </div>
            <div className="text-xs text-muted-foreground">90 days. New you.</div>
          </div>
        </div>

        <Tabs value={tab} onValueChange={(v) => setTab(v as "login" | "signup")}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Sign in</TabsTrigger>
            <TabsTrigger value="signup">Create account</TabsTrigger>
          </TabsList>

          <TabsContent value="login" className="mt-6">
            <LoginForm onSuccess={() => router.navigate({ to: "/dashboard" })} onLogin={login} />
          </TabsContent>
          <TabsContent value="signup" className="mt-6">
            <SignupForm onSuccess={() => router.navigate({ to: "/dashboard" })} onSignup={signup} />
          </TabsContent>
        </Tabs>
      </motion.div>
    </div>
  );
}

function LoginForm({
  onLogin,
  onSuccess,
}: {
  onLogin: (i: string, p: string, r?: boolean) => Promise<unknown>;
  onSuccess: () => void;
}) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await onLogin(identifier.trim(), password, remember);
          toast.success("Welcome back!");
          onSuccess();
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Login failed");
        } finally {
          setBusy(false);
        }
      }}
      className="space-y-4"
    >
      <div className="space-y-1.5">
        <Label htmlFor="identifier">Email or Username</Label>
        <Input id="identifier" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required maxLength={255} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required maxLength={128} />
      </div>
      <div className="flex items-center justify-between text-sm">
        <label className="flex items-center gap-2">
          <Checkbox checked={remember} onCheckedChange={(v) => setRemember(!!v)} />
          Remember me
        </label>
        <button
          type="button"
          className="text-primary hover:underline"
          onClick={() => toast.info("Password reset email would be sent (backend stub).")}
        >
          Forgot password?
        </button>
      </div>
      <Button type="submit" disabled={busy} className="w-full gradient-primary text-primary-foreground shadow-glow">
        {busy ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

function SignupForm({
  onSignup,
  onSuccess,
}: {
  onSignup: (i: { firstName: string; lastName: string; username: string; email: string; password: string }) => Promise<unknown>;
  onSuccess: () => void;
}) {
  const [form, setForm] = useState({ firstName: "", lastName: "", username: "", email: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const parsed = signupSchema.safeParse(form);
        if (!parsed.success) {
          toast.error(parsed.error.issues[0].message);
          return;
        }
        setBusy(true);
        try {
          await onSignup(parsed.data);
          toast.success("Account created — let's start your 90 days!");
          onSuccess();
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Signup failed");
        } finally {
          setBusy(false);
        }
      }}
      className="space-y-4"
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="firstName">First name</Label>
          <Input id="firstName" value={form.firstName} onChange={set("firstName")} required maxLength={50} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lastName">Last name</Label>
          <Input id="lastName" value={form.lastName} onChange={set("lastName")} required maxLength={50} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="username">Username</Label>
        <Input id="username" value={form.username} onChange={set("username")} required maxLength={30} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" value={form.email} onChange={set("email")} required maxLength={255} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" value={form.password} onChange={set("password")} required maxLength={128} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirm">Confirm</Label>
          <Input id="confirm" type="password" value={form.confirm} onChange={set("confirm")} required maxLength={128} />
        </div>
      </div>
      <Button type="submit" disabled={busy} className="w-full gradient-primary text-primary-foreground shadow-glow">
        {busy ? "Creating…" : "Create account"}
      </Button>
    </form>
  );
}
