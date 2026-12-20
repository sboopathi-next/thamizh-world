import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongoose";
import User from "@/models/User";
import Habit from "@/models/Habit";
import { getTodayString } from "@/lib/utils-app";
import { getOrSyncDailyLog } from "@/lib/daily-log-helpers";

export async function GET() {
  try {
    await connectToDatabase();
    const user = await User.findOne({ name: "Thamizh" });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const habits = await Habit.find({ user: user._id, active: true }).sort({
      sortOrder: 1,
      createdAt: 1,
    });
    return NextResponse.json({ success: true, habits });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await connectToDatabase();
    const user = await User.findOne({ name: "Thamizh" });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json({ error: "Task name is required" }, { status: 400 });
    }

    const rawSubtasks = Array.isArray(body.subtasks) ? body.subtasks : [];
    const subtasks = rawSubtasks
      .map((s: any, idx: number) => ({
        id: s?.id || `sub-${Date.now()}-${idx}`,
        label: String(typeof s === "string" ? s : s?.label || "").trim(),
      }))
      .filter((s: any) => s.label.length > 0);

    const lastHabit = await Habit.findOne({ user: user._id }).sort({ sortOrder: -1 });
    const sortOrder = lastHabit ? (lastHabit.sortOrder || 10) + 1 : 10;

    const habit = await Habit.create({
      user: user._id,
      name,
      target: Number(body.target) > 0 ? Number(body.target) : 1,
      unit: String(body.unit || "Daily").trim(),
      xp: Number(body.xp) > 0 ? Number(body.xp) : 20,
      category: body.category || "custom",
      inputType: body.inputType || "boolean",
      subtasks,
      sortOrder,
      active: true,
    });

    const dailyLog = await getOrSyncDailyLog(user._id, getTodayString());
    return NextResponse.json({ success: true, habit, dailyLog });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
