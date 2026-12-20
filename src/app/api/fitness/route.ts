import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongoose";
import FitnessLog from "@/models/FitnessLog";
import Habit from "@/models/Habit";
import User from "@/models/User";
import { getTodayString } from "@/lib/utils-app";
import { getOrSyncDailyLog } from "@/lib/daily-log-helpers";

export async function GET() {
  try {
    await connectToDatabase();
    const user = await User.findOne({ name: "Thamizh" });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
    const today = getTodayString();
    let log = await FitnessLog.findOne({ user: user._id, date: today });
    if (!log) {
      log = await FitnessLog.create({ user: user._id, date: today, activities: [] });
    }
    const history = await FitnessLog.find({ user: user._id }).sort({ date: -1 }).limit(30);
    return NextResponse.json({ success: true, log, history, today });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    await connectToDatabase();
    const body = await req.json();
    const user = await User.findOne({ name: "Thamizh" });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
    const today = body.date || getTodayString();

    const activities = Array.isArray(body.activities)
      ? body.activities.filter((a: any) => a && Number(a.minutes) > 0)
      : undefined;

    let workoutMinutes = Number(body.workoutMinutes) || 0;
    let walkingMinutes = Number(body.walkingMinutes) || 0;
    let steps = Number(body.steps) || 0;
    let distanceKm = Number(body.distanceKm) || 0;

    if (activities) {
      walkingMinutes = activities
        .filter((a: any) => String(a.type).toLowerCase() === "walking")
        .reduce((sum: number, a: any) => sum + (Number(a.minutes) || 0), 0);
      workoutMinutes = activities.reduce(
        (sum: number, a: any) => sum + (Number(a.minutes) || 0),
        0
      );
      steps = activities.reduce((sum: number, a: any) => sum + (Number(a.steps) || 0), 0);
      distanceKm = Number(
        activities
          .reduce((sum: number, a: any) => sum + (Number(a.distanceKm) || 0), 0)
          .toFixed(2)
      );
    }

    const updateDoc: any = {
      workoutMinutes,
      walkingMinutes,
      steps,
      distanceKm,
      calories: Number(body.calories) || 0,
      waterLiters: Number(body.waterLiters) || 0,
      weight: body.weight ? Number(body.weight) : undefined,
      notes: String(body.notes || ""),
    };
    if (activities !== undefined) updateDoc.activities = activities;

    const log = await FitnessLog.findOneAndUpdate(
      { user: user._id, date: today },
      updateDoc,
      { new: true, upsert: true }
    );

    // Sync total fitness minutes to today's Fitness / Walking daily task
    const fitnessHabit = await Habit.findOne({ user: user._id, category: "fitness", active: true });
    if (fitnessHabit && workoutMinutes >= 0) {
      const dailyLog = await getOrSyncDailyLog(user._id, today);
      if (dailyLog) {
        const idx = dailyLog.habits.findIndex((h: any) => {
          const id = h.habit?._id ? h.habit._id.toString() : h.habit?.toString();
          return id === fitnessHabit._id.toString();
        });
        if (idx !== -1) {
          dailyLog.habits[idx].loggedValue = workoutMinutes;
          dailyLog.markModified("habits");
          await dailyLog.save();
        }
      }
    }

    return NextResponse.json({ success: true, log });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
