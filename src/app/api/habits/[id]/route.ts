import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongoose";
import User from "@/models/User";
import Habit from "@/models/Habit";
import { getTodayString } from "@/lib/utils-app";
import { getOrSyncDailyLog } from "@/lib/daily-log-helpers";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const { id } = await context.params;
    const user = await User.findOne({ name: "Thamizh" });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const body = await req.json();
    const habit = await Habit.findOne({ _id: id, user: user._id });
    if (!habit) return NextResponse.json({ error: "Task not found" }, { status: 404 });

    if (typeof body.name === "string" && body.name.trim()) habit.name = body.name.trim();
    if (body.target !== undefined && Number(body.target) > 0) habit.target = Number(body.target);
    if (typeof body.unit === "string" && body.unit.trim()) habit.unit = body.unit.trim();
    if (body.xp !== undefined && Number(body.xp) >= 0) habit.xp = Number(body.xp);
    if (body.inputType) habit.inputType = body.inputType;
    if (Array.isArray(body.subtasks)) {
      habit.subtasks = body.subtasks
        .map((s: any, idx: number) => ({
          id: s?.id || `sub-${Date.now()}-${idx}`,
          label: String(typeof s === "string" ? s : s?.label || "").trim(),
        }))
        .filter((s: any) => s.label.length > 0);
    }

    await habit.save();
    const dailyLog = await getOrSyncDailyLog(user._id, getTodayString());
    return NextResponse.json({ success: true, habit, dailyLog });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const { id } = await context.params;
    const user = await User.findOne({ name: "Thamizh" });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const habit = await Habit.findOneAndUpdate(
      { _id: id, user: user._id },
      { $set: { active: false } },
      { new: true }
    );
    if (!habit) return NextResponse.json({ error: "Task not found" }, { status: 404 });

    const dailyLog = await getOrSyncDailyLog(user._id, getTodayString());
    return NextResponse.json({ success: true, dailyLog });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
