import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/contexts/AuthContext";
import { profileService } from "@/services/profileService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Profile — JK HabitFlow" }] }),
  component: () => (
    <AppShell>
      <ProfilePage />
    </AppShell>
  ),
});

function ProfilePage() {
  const { user, refresh } = useAuth();
  if (!user) return null;
  const [profile, setProfile] = useState(() => profileService.get(user.id));
  const initials = `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.toUpperCase();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Profile</h1>
        <p className="text-sm text-muted-foreground">How others see you on HabitFlow.</p>
      </div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl glass p-6 shadow-card">
        <div className="flex items-center gap-5">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl gradient-primary text-2xl font-bold text-primary-foreground shadow-glow">
            {initials}
          </div>
          <div>
            <div className="font-display text-xl font-semibold">{user.firstName} {user.lastName}</div>
            <div className="text-sm text-muted-foreground">@{user.username} · {user.email}</div>
          </div>
        </div>
      </motion.div>

      <motion.form
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        onSubmit={(e) => {
          e.preventDefault();
          profileService.update(user.id, profile);
          toast.success("Profile updated");
          refresh();
        }}
        className="rounded-2xl glass p-6 shadow-card space-y-4"
      >
        <h3 className="font-display text-lg font-semibold">Details</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mobile">
            <Input value={profile.mobile ?? ""} maxLength={20} onChange={(e) => setProfile({ ...profile, mobile: e.target.value })} />
          </Field>
          <Field label="Date of birth">
            <Input type="date" value={profile.dob ?? ""} onChange={(e) => setProfile({ ...profile, dob: e.target.value })} />
          </Field>
          <Field label="Gender">
            <Select value={profile.gender ?? ""} onValueChange={(v) => setProfile({ ...profile, gender: v as never })}>
              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="female">Female</SelectItem>
                <SelectItem value="other">Other</SelectItem>
                <SelectItem value="prefer_not_say">Prefer not to say</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Occupation">
            <Input value={profile.occupation ?? ""} maxLength={80} onChange={(e) => setProfile({ ...profile, occupation: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Bio">
              <Textarea rows={3} value={profile.bio ?? ""} maxLength={500} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} />
            </Field>
          </div>
        </div>
        <Button type="submit" className="gradient-primary text-primary-foreground shadow-glow">Save changes</Button>
      </motion.form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
