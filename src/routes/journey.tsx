import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/contexts/AuthContext";
import { journeyService } from "@/services/journeyService";
import { addDays, today } from "@/lib/storage";
import type { HabitJourney } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Plus, Calendar } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/journey")({
  head: () => ({ meta: [{ title: "90-Day Journey — JK HabitFlow" }] }),
  component: () => (
    <AppShell>
      <JourneyPage />
    </AppShell>
  ),
});

function JourneyPage() {
  const { user } = useAuth();
  if (!user) return null;
  const [list, setList] = useState<HabitJourney[]>(() => journeyService.list(user.id));
  const [form, setForm] = useState({ title: "", description: "", startDate: today(), endDate: addDays(today(), 89) });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">90-Day Journey</h1>
        <p className="text-sm text-muted-foreground">Personal · Learning · Fitness · Career — your structured journeys.</p>
      </div>

      <motion.form
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.title.trim()) return toast.error("Title is required");
          const j = journeyService.create(user.id, {
            title: form.title.trim(),
            description: form.description.trim() || undefined,
            startDate: form.startDate,
            endDate: form.endDate,
            status: "active",
          });
          setList([...list, j]);
          setForm({ title: "", description: "", startDate: today(), endDate: addDays(today(), 89) });
          toast.success("Journey created");
        }}
        className="rounded-2xl glass p-6 shadow-card"
      >
        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl gradient-primary text-primary-foreground shadow-soft">
            <Plus className="h-4 w-4" />
          </div>
          <h3 className="font-display text-lg font-semibold">Start a new journey</h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={form.title} maxLength={80} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. 90 Days to Strong" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="d">Description</Label>
            <Textarea id="d" rows={2} maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s">Start date</Label>
            <Input id="s" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value, endDate: addDays(e.target.value, 89) })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="e">End date</Label>
            <Input id="e" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </div>
        </div>
        <Button type="submit" className="mt-4 gradient-primary text-primary-foreground shadow-glow">Create journey</Button>
      </motion.form>

      <div className="grid gap-3">
        {list.map((j, i) => {
          const totalDays = Math.max(1, Math.round((new Date(j.endDate).getTime() - new Date(j.startDate).getTime()) / 86400000) + 1);
          const elapsed = Math.min(totalDays, Math.max(0, Math.round((new Date(today()).getTime() - new Date(j.startDate).getTime()) / 86400000) + 1));
          const pct = Math.round((elapsed / totalDays) * 100);
          return (
            <motion.div
              key={j.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="rounded-2xl glass p-5 shadow-card"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <h3 className="font-display text-lg font-semibold">{j.title}</h3>
                    <Badge variant="outline" className="capitalize">{j.status}</Badge>
                  </div>
                  {j.description && <p className="mt-1 text-sm text-muted-foreground">{j.description}</p>}
                  <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{j.startDate} → {j.endDate}</span>
                    <span>Day {elapsed} of {totalDays}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {j.status === "active" ? (
                    <Button variant="outline" size="sm" onClick={() => {
                      journeyService.update(user.id, j.id, { status: "cancelled" });
                      setList(journeyService.list(user.id));
                    }}>Cancel</Button>
                  ) : null}
                </div>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: pct + "%" }}
                  transition={{ duration: 0.8 }}
                  className="h-full gradient-primary"
                />
              </div>
              <div className="mt-1 text-right text-xs text-muted-foreground">{pct}% elapsed</div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
