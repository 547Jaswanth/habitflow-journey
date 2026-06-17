import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/contexts/AuthContext";
import { settingsService } from "@/services/profileService";
import { useTheme } from "@/hooks/useTheme";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Sun, Moon, Monitor } from "lucide-react";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings — JK HabitFlow" }] }),
  component: () => (
    <AppShell>
      <SettingsPage />
    </AppShell>
  ),
});

function SettingsPage() {
  const { user, logout } = useAuth();
  if (!user) return null;
  const [s, setS] = useState(() => settingsService.get(user.id));
  const { theme, setTheme } = useTheme();

  const save = (next: typeof s) => {
    setS(next);
    settingsService.update(user.id, next);
    toast.success("Settings saved");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">Personalize your experience.</p>
      </div>

      <Section title="Appearance">
        <div className="flex flex-wrap gap-2">
          {(["light", "dark", "system"] as const).map((t) => {
            const Icon = t === "light" ? Sun : t === "dark" ? Moon : Monitor;
            const active = theme === t;
            return (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={
                  "flex items-center gap-2 rounded-xl border px-4 py-2 text-sm capitalize transition-all " +
                  (active ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted")
                }
              >
                <Icon className="h-4 w-4" />
                {t}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Notifications">
        {([
          ["dailyReminder", "Daily reminder"],
          ["goalReminder", "Goal reminder"],
          ["missedHabit", "Missed habit alert"],
          ["achievements", "Achievement unlocked"],
        ] as const).map(([k, label]) => (
          <Row key={k} label={label}>
            <Switch
              checked={s.notifications[k]}
              onCheckedChange={(v) => save({ ...s, notifications: { ...s.notifications, [k]: !!v } })}
            />
          </Row>
        ))}
      </Section>

      <Section title="Privacy">
        <Row label="Make profile public">
          <Switch
            checked={s.privacy.publicProfile}
            onCheckedChange={(v) => save({ ...s, privacy: { ...s.privacy, publicProfile: !!v } })}
          />
        </Row>
      </Section>

      <Section title="Account">
        <Button variant="destructive" onClick={() => logout()}>Sign out</Button>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl glass p-6 shadow-card space-y-3">
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      {children}
    </motion.div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-muted/40 px-4 py-3">
      <Label className="text-sm">{label}</Label>
      {children}
    </div>
  );
}
