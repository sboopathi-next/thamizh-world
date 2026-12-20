import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongoose";
import User from "@/models/User";
import DailyLog from "@/models/DailyLog";
import Habit from "@/models/Habit";
import { applyUserXP } from "@/lib/daily-log-helpers";

export async function POST(req: Request) {
  try {
    await connectToDatabase();

    const { logId, habitId, completed } = await req.json();

    const user = await User.findOne({ name: "Thamizh" });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    let dailyLog = await DailyLog.findById(logId).populate("habits.habit");
    if (!dailyLog) return NextResponse.json({ error: "Log not found" }, { status: 404 });

    const habitIndex = dailyLog.habits.findIndex((h: any) => {
      const id = h.habit?._id ? h.habit._id.toString() : h.habit?.toString();
      return id === habitId;
    });

    if (habitIndex === -1) return NextResponse.json({ error: "Habit not in log" }, { status: 404 });

    const habitInfo = await Habit.findById(habitId);
    if (!habitInfo) return NextResponse.json({ error: "Habit info not found" }, { status: 404 });

    const wasCompleted = Boolean(dailyLog.habits[habitIndex].completed);

    if (wasCompleted !== Boolean(completed)) {
      dailyLog.habits[habitIndex].completed = Boolean(completed);
      const xpChange = completed ? habitInfo.xp : -habitInfo.xp;
      dailyLog.totalXP = Math.max(0, (dailyLog.totalXP || 0) + xpChange);

      const totalHabits = dailyLog.habits.length;
      const completedHabits = dailyLog.habits.filter((h: any) => h.completed).length;
      dailyLog.score = totalHabits > 0 ? Math.round((completedHabits / totalHabits) * 100) : 0;

      await dailyLog.save();
      dailyLog = await DailyLog.findById(logId).populate("habits.habit");
      const leveledUp = await applyUserXP(user, xpChange);

      const safeUser = await User.findById(user._id).select("-password");
      return NextResponse.json({ success: true, user: safeUser, dailyLog, leveledUp });
    }

    const safeUser = await User.findById(user._id).select("-password");
    return NextResponse.json({ success: true, user: safeUser, dailyLog, message: "No changes needed" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
