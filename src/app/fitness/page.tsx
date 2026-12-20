"use client";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Loader2, Footprints, Droplets, Flame, Weight, Plus, Trash2 } from "lucide-react";

const ACTIVITY_TYPES = [
  "Walking",
  "Exercise",
  "Yoga",
  "Stretching",
  "Running",
  "Cycling",
  "Strength",
  "Other",
];

interface Activity {
  type: string;
  minutes: number;
  steps?: number;
  distanceKm?: number;
  notes?: string;
}

export default function FitnessPage() {
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [newAct, setNewAct] = useState({
    type: "Walking",
    minutes: "20",
    steps: "",
    distanceKm: "",
    notes: "",
  });
  const [form, setForm] = useState({
    calories: "",
    waterLiters: "",
    weight: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    async function load() {
      await fetch("/api/init");
      const r = await fetch("/api/fitness");
      const d = await r.json();
      if (d.success && d.log) {
        setActivities(d.log.activities || []);
        setForm({
          calories: d.log.calories ? String(d.log.calories) : "",
          waterLiters: d.log.waterLiters ? String(d.log.waterLiters) : "",
          weight: d.log.weight ? String(d.log.weight) : "",
          notes: d.log.notes || "",
        });
      }
      setLoading(false);
    }
    load();
  }, []);

  const persist = async (nextActivities: Activity[], nextForm = form) => {
    setSaving(true);
    try {
      const res = await fetch("/api/fitness", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activities: nextActivities,
          calories: Number(nextForm.calories) || 0,
          waterLiters: Number(nextForm.waterLiters) || 0,
          weight: nextForm.weight ? Number(nextForm.weight) : undefined,
          notes: nextForm.notes,
        }),
      });
      const data = await res.json();
      if (data.success && data.log) {
        setActivities(data.log.activities || nextActivities);
        setSaved(true);
        setTimeout(() => setSaved(false), 1800);
      }
    } finally {
      setSaving(false);
    }
  };

  const addActivity = async () => {
    const mins = Number(newAct.minutes);
    if (!mins || mins <= 0) return;
    const next: Activity[] = [
      ...activities,
      {
        type: newAct.type,
        minutes: mins,
        steps: Number(newAct.steps) || 0,
        distanceKm: Number(newAct.distanceKm) || 0,
        notes: newAct.notes.trim(),
      },
    ];
    setActivities(next);
    setNewAct({ type: "Walking", minutes: "20", steps: "", distanceKm: "", notes: "" });
    await persist(next);
  };

  const removeActivity = async (idx: number) => {
    const next = activities.filter((_, i) => i !== idx);
    setActivities(next);
    await persist(next);
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-primary w-10 h-10" />
      </div>
    );

  const totalMinutes = activities.reduce((s, a) => s + (Number(a.minutes) || 0), 0);
  const walkingMinutes = activities
    .filter((a) => a.type.toLowerCase() === "walking")
    .reduce((s, a) => s + (Number(a.minutes) || 0), 0);
  const totalSteps = activities.reduce((s, a) => s + (Number(a.steps) || 0), 0);
  const activePct = Math.min((totalMinutes / 30) * 100, 100);
  const waterPct = Math.min(((Number(form.waterLiters) || 0) / 3) * 100, 100);

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-3xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold mb-1">🚶‍♀️ Fitness & Walking Log</h1>
        <p className="text-muted-foreground text-sm">
          Every movement counts — log even a 10-minute walk, stretch, yoga, or workout.
        </p>
      </header>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="glass border-0 bg-sky-50 dark:bg-sky-950/20">
          <CardContent className="p-4 text-center">
            <Footprints size={22} className="text-sky-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-sky-600">
              {totalMinutes}
              <span className="text-xs font-normal ml-1">min</span>
            </p>
            <p className="text-[11px] text-muted-foreground">
              Walking: {walkingMinutes}m
            </p>
            <Progress value={activePct} className="h-1.5 mt-2" />
          </CardContent>
        </Card>
        <Card className="glass border-0 bg-orange-50 dark:bg-orange-950/20">
          <CardContent className="p-4 text-center">
            <Flame size={22} className="text-orange-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-orange-600">{totalSteps}</p>
            <p className="text-[11px] text-muted-foreground">Steps logged</p>
          </CardContent>
        </Card>
        <Card className="glass border-0 bg-blue-50 dark:bg-blue-950/20">
          <CardContent className="p-4 text-center">
            <Droplets size={22} className="text-blue-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-blue-600">
              {form.waterLiters || 0}
              <span className="text-xs font-normal ml-1">L</span>
            </p>
            <p className="text-[11px] text-muted-foreground">Water (target 3L)</p>
            <Progress value={waterPct} className="h-1.5 mt-2" />
          </CardContent>
        </Card>
      </div>

      {/* Add Walking / Activity Entry */}
      <Card className="glass border-primary/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Log an Activity (Walking Counts!)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {ACTIVITY_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setNewAct({ ...newAct, type: t })}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                  newAct.type === t
                    ? "bg-primary text-primary-foreground border-primary"
                    : "glass border-primary/20 hover:bg-primary/10"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1">Minutes</label>
              <input
                type="number"
                min="1"
                value={newAct.minutes}
                onChange={(e) => setNewAct({ ...newAct, minutes: e.target.value })}
                className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/60 dark:bg-gray-900/40"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Steps (optional)</label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 3000"
                value={newAct.steps}
                onChange={(e) => setNewAct({ ...newAct, steps: e.target.value })}
                className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/60 dark:bg-gray-900/40"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Distance km (optional)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                placeholder="e.g. 1.5"
                value={newAct.distanceKm}
                onChange={(e) => setNewAct({ ...newAct, distanceKm: e.target.value })}
                className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/60 dark:bg-gray-900/40"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Optional note (e.g., morning terrace walk)"
              value={newAct.notes}
              onChange={(e) => setNewAct({ ...newAct, notes: e.target.value })}
              className="flex-1 glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/60 dark:bg-gray-900/40"
            />
            <button
              type="button"
              disabled={saving || !newAct.minutes}
              onClick={addActivity}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 flex items-center gap-1"
            >
              <Plus size={16} /> Add
            </button>
          </div>

          {/* Today's Activities List */}
          {activities.length > 0 && (
            <div className="space-y-2 pt-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Today&apos;s Activities
              </p>
              {activities.map((a, idx) => (
                <div
                  key={idx}
                  className="rounded-xl px-3.5 py-2.5 bg-white/45 dark:bg-gray-900/35 border border-primary/15 flex items-center justify-between gap-2"
                >
                  <div className="text-sm flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="border-sky-500/30 text-sky-700 dark:text-sky-300">
                      {a.type}
                    </Badge>
                    <span className="font-semibold">{a.minutes} min</span>
                    {a.steps ? <span className="text-xs text-muted-foreground">{a.steps} steps</span> : null}
                    {a.distanceKm ? <span className="text-xs text-muted-foreground">{a.distanceKm} km</span> : null}
                    {a.notes && <span className="text-xs italic text-muted-foreground">• {a.notes}</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeActivity(idx)}
                    className="p-1 text-muted-foreground hover:text-rose-500"
                    title="Remove activity"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Water, Calories & Weight */}
      <Card className="glass border-primary/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Water, Calories & Weight (Optional)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1 flex items-center gap-1">
                <Droplets size={13} className="text-blue-400" /> Water (L)
              </label>
              <input
                type="number"
                step="0.5"
                placeholder="2.5"
                value={form.waterLiters}
                onChange={(e) => setForm({ ...form, waterLiters: e.target.value })}
                className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/50 dark:bg-gray-900/40"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1 flex items-center gap-1">
                <Flame size={13} className="text-orange-400" /> Calories
              </label>
              <input
                type="number"
                placeholder="200"
                value={form.calories}
                onChange={(e) => setForm({ ...form, calories: e.target.value })}
                className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/50 dark:bg-gray-900/40"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1 flex items-center gap-1">
                <Weight size={13} className="text-purple-400" /> Weight (kg)
              </label>
              <input
                type="number"
                step="0.1"
                placeholder="55"
                value={form.weight}
                onChange={(e) => setForm({ ...form, weight: e.target.value })}
                className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/50 dark:bg-gray-900/40"
              />
            </div>
          </div>
          <textarea
            placeholder="Overall fitness note..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            rows={2}
            className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/50 dark:bg-gray-900/40 resize-none"
          />
          <button
            onClick={() => persist(activities, form)}
            disabled={saving}
            className="w-full bg-primary text-primary-foreground py-2.5 rounded-xl text-sm font-semibold hover:bg-primary/90 disabled:opacity-50"
          >
            {saving ? "Saving..." : saved ? "✅ Saved!" : "Save Fitness Log"}
          </button>
        </CardContent>
      </Card>
    </div>
  );
}
