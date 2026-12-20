import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongoose";
import User from "@/models/User";
import DailyLog from "@/models/DailyLog";
import Habit from "@/models/Habit";
import { applyUserXP } from "@/lib/daily-log-helpers";

export async function PATCH(req: Request) {
  try {
    await connectToDatabase();
    const user = await User.findOne({ name: "Thamizh" });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const body = await req.json();
    const { logId, habitId, loggedTime, loggedValue, note, subtaskId, subtaskCompleted, tomorrowPlan } = body;

    let dailyLog = await DailyLog.findById(logId).populate("habits.habit");
    if (!dailyLog) return NextResponse.json({ error: "Daily log not found" }, { status: 404 });

    // Update tomorrow's plan if provided
    if (tomorrowPlan) {
      dailyLog.tomorrowPlan = {
        subject1: String(tomorrowPlan.subject1 ?? dailyLog.tomorrowPlan?.subject1 ?? ""),
        topic1: String(tomorrowPlan.topic1 ?? dailyLog.tomorrowPlan?.topic1 ?? ""),
        subject2: String(tomorrowPlan.subject2 ?? dailyLog.tomorrowPlan?.subject2 ?? ""),
        topic2: String(tomorrowPlan.topic2 ?? dailyLog.tomorrowPlan?.topic2 ?? ""),
      };
      await dailyLog.save();
      dailyLog = await DailyLog.findById(logId).populate("habits.habit");
      const safeUser = await User.findById(user._id).select("-password");
      return NextResponse.json({ success: true, dailyLog, user: safeUser });
    }

    const habitIndex = dailyLog.habits.findIndex((h: any) => {
      const id = h.habit?._id ? h.habit._id.toString() : h.habit?.toString();
      return id === habitId;
    });
    if (habitIndex === -1) return NextResponse.json({ error: "Task not in daily log" }, { status: 404 });

    const entry = dailyLog.habits[habitIndex];
    const habitInfo = await Habit.findById(habitId);
    if (!habitInfo) return NextResponse.json({ error: "Task not found" }, { status: 404 });

    if (loggedTime !== undefined) entry.loggedTime = String(loggedTime || "");
    if (loggedValue !== undefined) {
      const num = loggedValue === "" || loggedValue === null ? null : Number(loggedValue);
      entry.loggedValue = num !== null && !Number.isNaN(num) ? num : null;
    }
    if (note !== undefined) entry.note = String(note || "");

    if (subtaskId !== undefined) {
      const subtasks = Array.isArray(entry.subtasks) ? entry.subtasks : [];
      const stIdx = subtasks.findIndex((s: any) => s.id === subtaskId);
      if (stIdx !== -1) {
        subtasks[stIdx].completed = Boolean(subtaskCompleted);
        entry.subtasks = subtasks;
      }
    }

    // Auto-mark complete if logging a time or meeting numeric target (without forcing uncheck when editing)
    let leveledUp = false;
    const wasCompleted = Boolean(entry.completed);
    let autoComplete = wasCompleted;

    if (body.completed !== undefined) {
      autoComplete = Boolean(body.completed);
    } else if (loggedTime !== undefined && String(loggedTime).trim() !== "") {
      autoComplete = true;
    } else if (loggedValue !== undefined && entry.loggedValue !== null) {
      if (habitInfo.category === "sleep") {
        autoComplete = entry.loggedValue > 0;
      } else {
        autoComplete = entry.loggedValue >= (habitInfo.target || 1);
      }
    }

    if (autoComplete !== wasCompleted) {
      entry.completed = autoComplete;
      const xpChange = autoComplete ? habitInfo.xp : -habitInfo.xp;
      dailyLog.totalXP = Math.max(0, (dailyLog.totalXP || 0) + xpChange);
      leveledUp = await applyUserXP(user, xpChange);
    }

    const totalHabits = dailyLog.habits.length;
    const completedHabits = dailyLog.habits.filter((h: any) => h.completed).length;
    dailyLog.score = totalHabits > 0 ? Math.round((completedHabits / totalHabits) * 100) : 0;

    dailyLog.markModified("habits");
    await dailyLog.save();

    dailyLog = await DailyLog.findById(logId).populate("habits.habit");
    const safeUser = await User.findById(user._id).select("-password");
    return NextResponse.json({ success: true, dailyLog, user: safeUser, leveledUp });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
