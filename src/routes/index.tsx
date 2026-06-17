import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { Flame, Target, Trophy, TrendingUp, Calendar, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "JK HabitFlow — Build Consistency in 90 Days" },
      {
        name: "description",
        content:
          "Plan, track, analyze and improve your habits over a structured 90-day journey. Daily tracking, streaks, analytics and achievements.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!loading && user) router.navigate({ to: "/dashboard" });
  }, [user, loading, router]);

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Top nav */}
      <header className="relative z-10 flex items-center justify-between px-6 py-5 lg:px-12">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl gradient-primary shadow-glow">
            <Flame className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="font-display text-lg font-bold">
            JK <span className="text-gradient">HabitFlow</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/auth">
            <Button variant="ghost">Sign in</Button>
          </Link>
          <Link to="/auth" search={{ mode: "signup" } as never}>
            <Button className="gradient-primary text-primary-foreground shadow-glow">
              Get started
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pt-12 pb-20 text-center lg:pt-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs font-medium text-muted-foreground"
        >
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          AI-powered 90-day habit tracking platform
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="font-display text-5xl font-bold leading-[1.05] tracking-tight lg:text-7xl"
        >
          Build the habits that <br />
          <span className="text-gradient">change everything.</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground"
        >
          Plan, track and analyze your habits across a structured 90-day journey.
          Daily streaks, focus scores, calendar heatmaps and achievements that keep you accountable.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-8 flex flex-wrap justify-center gap-3"
        >
          <Link to="/auth" search={{ mode: "signup" } as never}>
            <Button size="lg" className="gradient-primary text-primary-foreground shadow-glow">
              Start your 90 days
            </Button>
          </Link>
          <Link to="/auth">
            <Button size="lg" variant="outline">
              I have an account
            </Button>
          </Link>
        </motion.div>

        {/* Feature grid */}
        <div className="mt-20 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Target, title: "Daily tracking", desc: "Mark completed, partial or missed. Auto-close at midnight.", tone: "gradient-primary" },
            { icon: TrendingUp, title: "Scores & streaks", desc: "Consistency %, focus score, streaks and 90-day completion.", tone: "gradient-info" },
            { icon: Calendar, title: "90-day calendar", desc: "Visualize every day with a color-coded journey heatmap.", tone: "gradient-success" },
            { icon: Trophy, title: "Achievements", desc: "Unlock 3, 7, 30, 60 and 90-day streak badges.", tone: "gradient-primary" },
            { icon: Flame, title: "Multiple journeys", desc: "Fitness, learning, career — structured goals in one place.", tone: "gradient-info" },
            { icon: Sparkles, title: "Beautiful analytics", desc: "Line, bar, area and pie charts that make progress obvious.", tone: "gradient-success" },
          ].map((f, i) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.05 }}
                className="rounded-2xl glass p-6 text-left shadow-card"
              >
                <div className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl text-primary-foreground shadow-soft ${f.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-info/20 blur-3xl" />
    </div>
  );
}
