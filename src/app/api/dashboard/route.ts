import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongoose";
import User from "@/models/User";
import Habit from "@/models/Habit";
import { getTodayString } from "@/lib/utils-app";
import { getOrSyncDailyLog } from "@/lib/daily-log-helpers";

export async function GET() {
  try {
    await connectToDatabase();

    const user = await User.findOne({ name: "Thamizh" }).select("-password");
    if (!user) {
      return NextResponse.json({ error: "User not initialized" }, { status: 404 });
    }

    const habits = await Habit.find({ user: user._id, active: true }).sort({
      sortOrder: 1,
      createdAt: 1,
    });
    const today = getTodayString();
    const dailyLog = await getOrSyncDailyLog(user._id, today);

    return NextResponse.json({ success: true, user, habits, dailyLog, today });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
