import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { motion } from "framer-motion";
import { Trophy, Lock } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/contexts/AuthContext";
import { achievementService } from "@/services/achievementService";
import { habitService } from "@/services/habitService";
import { scoreService } from "@/services/scoreService";

export const Route = createFileRoute("/achievements")({
  head: () => ({ meta: [{ title: "Achievements — JK HabitFlow" }] }),
  component: () => (
    <AppShell>
      <AchievementsPage />
    </AppShell>
  ),
});

function AchievementsPage() {
  const { user } = useAuth();
  if (!user) return null;
  const { streak, unlocked } = useMemo(() => {
    const habits = habitService.list(user.id);
    const logs = habitService.logs(user.id);
    const streak = scoreService.streak(habits, logs);
    const unlocked = achievementService.evaluate(user.id, streak);
    return { streak, unlocked };
  }, [user.id]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Achievements</h1>
        <p className="text-sm text-muted-foreground">Current streak: <span className="font-semibold text-foreground">{streak} days</span></p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {achievementService.catalog.map((b, i) => {
          const got = unlocked.some((u) => u.code === b.code);
          return (
            <motion.div
              key={b.code}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className={
                "relative overflow-hidden rounded-2xl p-6 shadow-card " +
                (got ? "glass" : "border border-border bg-muted/30")
              }
            >
              <div className={"mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl " + (got ? "gradient-primary text-primary-foreground shadow-glow" : "bg-muted text-muted-foreground")}>
                {got ? <Trophy className="h-6 w-6" /> : <Lock className="h-5 w-5" />}
              </div>
              <div className="font-display text-lg font-semibold">{b.title}</div>
              <div className="text-sm text-muted-foreground">{b.description}</div>
              <div className="mt-3 text-xs">
                {got ? <span className="text-success">Unlocked</span> : <span className="text-muted-foreground">{Math.max(0, b.threshold - streak)} days to go</span>}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
