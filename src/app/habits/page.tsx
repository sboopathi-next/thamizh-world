"use client";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Loader2, Plus, X } from "lucide-react";
import TaskCard from "@/components/TaskCard";

export default function HabitsPage() {
  const [loading, setLoading] = useState(true);
  const [dailyLog, setDailyLog] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newSubtaskInput, setNewSubtaskInput] = useState("");
  const [form, setForm] = useState({
    name: "",
    target: "1",
    unit: "Daily",
    xp: "20",
    inputType: "boolean",
    category: "custom",
    subtasks: [] as string[],
  });

  useEffect(() => {
    async function load() {
      await fetch("/api/init");
      const r = await fetch("/api/dashboard");
      const d = await r.json();
      if (d.success) {
        setDailyLog(d.dailyLog);
        setUser(d.user);
      }
      setLoading(false);
    }
    load();
  }, []);

  const toggleHabit = async (habitId: string, isDone: boolean) => {
    if (!dailyLog) return;
    const newStatus = !isDone;
    setDailyLog((prev: any) => ({
      ...prev,
      habits: prev.habits.map((h: any) =>
        (h.habit?._id || h.habit) === habitId ? { ...h, completed: newStatus } : h
      ),
    }));
    const res = await fetch("/api/habits/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ logId: dailyLog._id, habitId, completed: newStatus }),
    });
    const data = await res.json();
    if (data.success) {
      setUser(data.user);
      setDailyLog(data.dailyLog);
    }
  };

  const updateLog = async (habitId: string, payload: any) => {
    if (!dailyLog) return;
    const res = await fetch("/api/habits/log", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ logId: dailyLog._id, habitId, ...payload }),
    });
    const data = await res.json();
    if (data.success) {
      setUser(data.user);
      setDailyLog(data.dailyLog);
    }
  };

  const addTask = async () => {
    if (!form.name.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/habits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          target: Number(form.target) || 1,
          unit: form.unit.trim() || "Daily",
          xp: Number(form.xp) || 20,
          inputType: form.inputType,
          category: form.category,
          subtasks: form.subtasks.map((label, i) => ({ id: `sub-${Date.now()}-${i}`, label })),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setDailyLog(data.dailyLog);
        setForm({
          name: "",
          target: "1",
          unit: "Daily",
          xp: "20",
          inputType: "boolean",
          category: "custom",
          subtasks: [],
        });
        setNewSubtaskInput("");
        setShowAdd(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const deleteTask = async (habitId: string, name: string) => {
    if (!confirm(`Remove "${name}" from your daily tasks?`)) return;
    const res = await fetch(`/api/habits/${habitId}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) {
      setDailyLog(data.dailyLog);
    }
  };

  const updateSubtasks = async (habitId: string, subtasks: { id: string; label: string }[]) => {
    const res = await fetch(`/api/habits/${habitId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subtasks }),
    });
    const data = await res.json();
    if (data.success) {
      setDailyLog(data.dailyLog);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-primary w-10 h-10" />
      </div>
    );

  const completed = dailyLog?.habits?.filter((h: any) => h.completed).length || 0;
  const total = dailyLog?.habits?.length || 0;
  const scorePercent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-3xl mx-auto">
      <header className="mb-8 flex justify-between items-end gap-3">
        <div>
          <h1 className="text-3xl font-bold mb-1">✅ Daily Tasks</h1>
          <p className="text-muted-foreground text-sm">
            Edit wake-up time, sleep hours, study subtasks, walking & time with him — or add/remove tasks.
          </p>
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="flex items-center gap-1.5 bg-primary text-primary-foreground px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors flex-shrink-0"
        >
          <Plus size={16} /> Add Task
        </button>
      </header>

      {/* Add Task Form */}
      {showAdd && (
        <Card className="glass mb-6 border-primary/30">
          <CardHeader>
            <CardTitle className="text-lg">Create New Task</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-xs font-semibold block mb-1">Task Name</label>
              <input
                type="text"
                placeholder="e.g., Drink 3L water, Evening revision"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/50 dark:bg-gray-900/40"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-xs font-semibold block mb-1">Input Style</label>
                <select
                  value={form.inputType}
                  onChange={(e) => setForm({ ...form, inputType: e.target.value })}
                  className="w-full glass border border-primary/20 rounded-xl px-2.5 py-2 text-sm bg-white/50 dark:bg-gray-900/40"
                >
                  <option value="boolean">Checkbox</option>
                  <option value="time">Time Log</option>
                  <option value="number">Number / Hours</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Target</label>
                <input
                  type="number"
                  value={form.target}
                  onChange={(e) => setForm({ ...form, target: e.target.value })}
                  className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/50 dark:bg-gray-900/40"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Unit</label>
                <input
                  type="text"
                  placeholder="min / hrs / Daily"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/50 dark:bg-gray-900/40"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">XP</label>
                <input
                  type="number"
                  value={form.xp}
                  onChange={(e) => setForm({ ...form, xp: e.target.value })}
                  className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/50 dark:bg-gray-900/40"
                />
              </div>
            </div>

            {/* Optional Subtasks */}
            <div>
              <label className="text-xs font-semibold block mb-1">Subtasks (optional)</label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="e.g., Solved 20 questions"
                  value={newSubtaskInput}
                  onChange={(e) => setNewSubtaskInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newSubtaskInput.trim()) {
                      e.preventDefault();
                      setForm({ ...form, subtasks: [...form.subtasks, newSubtaskInput.trim()] });
                      setNewSubtaskInput("");
                    }
                  }}
                  className="flex-1 glass border border-primary/20 rounded-xl px-3 py-1.5 text-sm bg-white/50 dark:bg-gray-900/40"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newSubtaskInput.trim()) return;
                    setForm({ ...form, subtasks: [...form.subtasks, newSubtaskInput.trim()] });
                    setNewSubtaskInput("");
                  }}
                  className="px-3 py-1.5 rounded-xl glass border border-primary/20 text-xs font-semibold hover:bg-primary/10"
                >
                  Add
                </button>
              </div>
              {form.subtasks.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {form.subtasks.map((st, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium"
                    >
                      {st}
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            subtasks: form.subtasks.filter((_, i) => i !== idx),
                          })
                        }
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <button
                onClick={addTask}
                disabled={submitting || !form.name.trim()}
                className="flex-1 bg-primary text-primary-foreground py-2.5 rounded-xl text-sm font-semibold hover:bg-primary/90 disabled:opacity-50"
              >
                {submitting ? "Adding..." : "Save Task"}
              </button>
              <button
                onClick={() => setShowAdd(false)}
                className="px-4 py-2.5 glass border border-primary/20 rounded-xl text-sm"
              >
                Cancel
              </button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Progress Overview */}
      <Card className="glass mb-6 border-primary/20">
        <CardContent className="p-5">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold text-base">Today&apos;s Progress</h2>
            <Badge className="bg-primary/20 text-primary text-sm px-3 py-1">{scorePercent}%</Badge>
          </div>
          <Progress value={scorePercent} className="h-3 mb-2" />
          <p className="text-xs text-muted-foreground">
            {completed} of {total} tasks completed today • {user?.xp ? Math.floor(user.xp) : 0} XP current level
          </p>
        </CardContent>
      </Card>

      {/* Task List with full edit / subtask / delete support */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <CheckCircle2 className="text-primary" size={20} /> Manage Today&apos;s Tasks
        </h2>
        {dailyLog?.habits?.map((logItem: any) => {
          const habitId = typeof logItem.habit === "object" ? logItem.habit?._id : logItem.habit;
          return (
            <TaskCard
              key={habitId}
              logItem={logItem}
              manageMode={true}
              onToggleComplete={toggleHabit}
              onUpdateLog={updateLog}
              onDeleteTask={deleteTask}
              onUpdateSubtasks={updateSubtasks}
            />
          );
        })}
      </div>
    </div>
  );
}
