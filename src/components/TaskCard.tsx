"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Circle,
  Clock,
  Moon,
  BookOpen,
  Footprints,
  Heart,
  Sparkles,
  Trash2,
  Plus,
  X,
  ArrowRight,
  Check,
} from "lucide-react";

interface SubtaskLog {
  id: string;
  label: string;
  completed: boolean;
}

interface TaskCardProps {
  logItem: any;
  isNightMode?: boolean;
  manageMode?: boolean;
  onToggleComplete: (habitId: string, current: boolean) => void;
  onUpdateLog: (
    habitId: string,
    payload: {
      loggedTime?: string;
      loggedValue?: number | string | null;
      note?: string;
      subtaskId?: string;
      subtaskCompleted?: boolean;
      completed?: boolean;
    }
  ) => Promise<void>;
  onDeleteTask?: (habitId: string, name: string) => void;
  onUpdateSubtasks?: (habitId: string, subtasks: { id: string; label: string }[]) => Promise<void>;
}

function getCategoryIcon(category?: string, name?: string) {
  const n = (name || "").toLowerCase();
  if (category === "wakeup" || n.includes("wake")) return <Clock size={18} className="text-amber-500" />;
  if (category === "sleep" || n.includes("sleep")) return <Moon size={18} className="text-indigo-400" />;
  if (category === "study" || n.includes("study")) return <BookOpen size={18} className="text-emerald-500" />;
  if (category === "fitness" || n.includes("fitness") || n.includes("walk"))
    return <Footprints size={18} className="text-sky-500" />;
  if (category === "love" || n.includes("him") || n.includes("lover"))
    return <Heart size={18} className="text-rose-500" fill="currentColor" />;
  return <Sparkles size={18} className="text-primary" />;
}

export default function TaskCard({
  logItem,
  isNightMode = false,
  manageMode = false,
  onToggleComplete,
  onUpdateLog,
  onDeleteTask,
  onUpdateSubtasks,
}: TaskCardProps) {
  const habit = typeof logItem.habit === "object" ? logItem.habit : null;
  const habitId = habit?._id || logItem.habit;
  const name = habit?.name || "Task";
  const category = habit?.category || "custom";
  const inputType = habit?.inputType || "boolean";
  const target = habit?.target || 1;
  const unit = habit?.unit || "";
  const xp = habit?.xp || 20;
  const isDone = Boolean(logItem.completed);
  const subtasks: SubtaskLog[] = Array.isArray(logItem.subtasks) ? logItem.subtasks : [];

  const [timeVal, setTimeVal] = useState(logItem.loggedTime || "");
  const [numVal, setNumVal] = useState(
    logItem.loggedValue !== null && logItem.loggedValue !== undefined ? String(logItem.loggedValue) : ""
  );
  const [noteVal, setNoteVal] = useState(logItem.note || "");
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [newSubtask, setNewSubtask] = useState("");

  useEffect(() => {
    setTimeVal(logItem.loggedTime || "");
  }, [logItem.loggedTime]);

  useEffect(() => {
    setNumVal(
      logItem.loggedValue !== null && logItem.loggedValue !== undefined ? String(logItem.loggedValue) : ""
    );
  }, [logItem.loggedValue]);

  useEffect(() => {
    setNoteVal(logItem.note || "");
  }, [logItem.note]);

  const handleSave = async (payload: any) => {
    setSaving(true);
    try {
      await onUpdateLog(habitId, payload);
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 1500);
    } finally {
      setSaving(false);
    }
  };

  const handleAddSubtask = async () => {
    if (!newSubtask.trim() || !onUpdateSubtasks) return;
    const next = [
      ...(habit?.subtasks || []),
      { id: `sub-${Date.now()}`, label: newSubtask.trim() },
    ];
    await onUpdateSubtasks(habitId, next);
    setNewSubtask("");
  };

  const handleRemoveSubtask = async (subId: string) => {
    if (!onUpdateSubtasks) return;
    const next = (habit?.subtasks || []).filter((s: any) => s.id !== subId);
    await onUpdateSubtasks(habitId, next);
  };

  const isOnTimeWakeup = (() => {
    if (category !== "wakeup" || !timeVal) return null;
    const [h, m] = timeVal.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    const total = h * 60 + m;
    const targetMins = 4 * 60 + 30;
    return total <= targetMins
      ? { ok: true, label: "On time (≤ 4:30 AM)" }
      : { ok: false, label: `+${total - targetMins}m after 4:30` };
  })();

  const completedSubs = subtasks.filter((s) => s.completed).length;

  return (
    <div
      className={`glass p-4 rounded-2xl border transition-all ${
        isDone ? "border-primary/40 bg-primary/5" : "border-white/30 hover:border-primary/25"
      } ${isNightMode && isDone ? "bg-purple-950/40 border-purple-500/30" : ""}`}
    >
      {/* Top Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onToggleComplete(habitId, isDone)}
            className={`w-7 h-7 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
              isDone
                ? "bg-primary border-primary text-white"
                : "border-muted-foreground/30 hover:border-primary"
            }`}
            title={isDone ? "Mark incomplete" : "Mark complete"}
          >
            {isDone ? <CheckCircle2 size={16} /> : <Circle size={14} className="opacity-30" />}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {getCategoryIcon(category, name)}
              <span
                className={`font-semibold text-sm md:text-base ${
                  isDone ? "line-through text-muted-foreground" : ""
                }`}
              >
                {name}
              </span>
              {savedFlash && (
                <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-0.5">
                  <Check size={12} /> Saved
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {category === "wakeup"
                ? "Target: 4:30 AM (edit actual wake-up time below)"
                : category === "sleep"
                ? `Target: ${target} hrs (adjust hours slept anytime)`
                : category === "love"
                ? "Did I spend at least 10 min with him today?"
                : category === "fitness"
                ? `Target: ${target} min (walking counts too!)`
                : category === "study"
                ? `Flexible hours • ${completedSubs}/${subtasks.length} subtasks done`
                : `Target: ${target} ${unit}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-full">
            +{xp} XP
          </span>
          {manageMode && onDeleteTask && (
            <button
              type="button"
              onClick={() => onDeleteTask(habitId, name)}
              title="Remove task"
              className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Inline Controls per Input Type */}
      {(inputType === "time" || category === "wakeup") && (
        <div className="mt-3 pl-10 flex flex-wrap items-center gap-2">
          <input
            type="time"
            value={timeVal}
            onChange={(e) => setTimeVal(e.target.value)}
            className="glass border border-primary/20 rounded-xl px-3 py-1.5 text-sm bg-white/60 dark:bg-gray-900/40"
          />
          <button
            type="button"
            disabled={saving || !timeVal}
            onClick={() => handleSave({ loggedTime: timeVal })}
            className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-50"
          >
            Log Time
          </button>
          <button
            type="button"
            onClick={() => {
              setTimeVal("04:30");
              handleSave({ loggedTime: "04:30" });
            }}
            className="px-2.5 py-1.5 rounded-xl glass border border-primary/20 text-xs font-medium hover:bg-primary/10"
          >
            4:30 AM
          </button>
          {isOnTimeWakeup && (
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                isOnTimeWakeup.ok
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              }`}
            >
              {isOnTimeWakeup.label}
            </span>
          )}
        </div>
      )}

      {inputType === "number" && (
        <div className="mt-3 pl-10 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              step={category === "sleep" ? "0.5" : "1"}
              min="0"
              placeholder={
                category === "sleep" ? "7" : category === "love" ? "10" : String(target)
              }
              value={numVal}
              onChange={(e) => setNumVal(e.target.value)}
              className="w-24 glass border border-primary/20 rounded-xl px-3 py-1.5 text-sm bg-white/60 dark:bg-gray-900/40"
            />
            <span className="text-xs text-muted-foreground font-medium">{unit || "units"}</span>
            <button
              type="button"
              disabled={saving || numVal === ""}
              onClick={() => handleSave({ loggedValue: Number(numVal), note: noteVal })}
              className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-50"
            >
              Save
            </button>

            {category === "sleep" &&
              [5, 6, 7, 8].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => {
                    setNumVal(String(h));
                    handleSave({ loggedValue: h });
                  }}
                  className="px-2 py-1 rounded-lg glass border border-primary/20 text-xs hover:bg-primary/10"
                >
                  {h}h
                </button>
              ))}

            {category === "love" &&
              [10, 20, 30].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setNumVal(String(m));
                    handleSave({ loggedValue: m, note: noteVal });
                  }}
                  className="px-2 py-1 rounded-lg glass border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs hover:bg-rose-500/10"
                >
                  {m}m
                </button>
              ))}

            {category === "fitness" && (
              <>
                {[15, 30, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setNumVal(String(m));
                      handleSave({ loggedValue: m, note: noteVal || "Walking" });
                    }}
                    className="px-2 py-1 rounded-lg glass border border-sky-500/25 text-sky-700 dark:text-sky-300 text-xs hover:bg-sky-500/10"
                  >
                    {m}m walk
                  </button>
                ))}
                <Link
                  href="/fitness"
                  className="text-xs font-semibold text-primary flex items-center gap-1 hover:underline ml-auto"
                >
                  Detailed log <ArrowRight size={12} />
                </Link>
              </>
            )}
          </div>

          {(category === "love" || category === "fitness" || category === "sleep") && (
            <input
              type="text"
              placeholder={
                category === "love"
                  ? "Optional note (e.g., talked after dinner 💕)"
                  : category === "fitness"
                  ? "Optional note (e.g., evening walk, yoga, stretch)"
                  : "Optional sleep note (e.g., 10:30 PM - 5:30 AM)"
              }
              value={noteVal}
              onChange={(e) => setNoteVal(e.target.value)}
              onBlur={() => {
                if (noteVal !== (logItem.note || "")) {
                  handleSave({ note: noteVal });
                }
              }}
              className="w-full glass border border-primary/15 rounded-xl px-3 py-1.5 text-xs bg-white/40 dark:bg-gray-900/30"
            />
          )}
        </div>
      )}

      {/* Subtasks (e.g., Study: Solved 20 questions, Revised 1 time, Attended class today) */}
      {(subtasks.length > 0 || manageMode) && (
        <div className="mt-3 pl-10 space-y-2">
          {subtasks.length > 0 && (
            <div className="space-y-1.5">
              {subtasks.map((st) => (
                <div
                  key={st.id}
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 bg-white/40 dark:bg-gray-900/30 border border-primary/10"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLog(habitId, {
                        subtaskId: st.id,
                        subtaskCompleted: !st.completed,
                      })
                    }
                    className="flex items-center gap-2 text-left text-xs md:text-sm flex-1"
                  >
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${
                        st.completed
                          ? "bg-emerald-500 border-emerald-500 text-white"
                          : "border-muted-foreground/40"
                      }`}
                    >
                      {st.completed && <Check size={11} />}
                    </span>
                    <span className={st.completed ? "line-through text-muted-foreground" : ""}>
                      {st.label}
                    </span>
                  </button>
                  {manageMode && onUpdateSubtasks && (
                    <button
                      type="button"
                      onClick={() => handleRemoveSubtask(st.id)}
                      className="text-muted-foreground hover:text-rose-500 p-0.5"
                      title="Remove subtask"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {category === "study" && (
            <Link
              href="/study"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline pt-0.5"
            >
              Open IIT JAM BT Study Log <ArrowRight size={12} />
            </Link>
          )}

          {manageMode && onUpdateSubtasks && (
            <div className="flex gap-2 pt-1">
              <input
                type="text"
                placeholder="Add a subtask..."
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddSubtask()}
                className="flex-1 glass border border-primary/20 rounded-xl px-2.5 py-1 text-xs bg-white/50 dark:bg-gray-900/30"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                disabled={!newSubtask.trim()}
                className="px-2.5 py-1 rounded-xl bg-primary/15 text-primary text-xs font-semibold hover:bg-primary/25 disabled:opacity-40 flex items-center gap-1"
              >
                <Plus size={12} /> Add
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
