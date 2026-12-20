import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongoose";
import User from "@/models/User";
import Habit from "@/models/Habit";
import { DEFAULT_STUDY_SUBTASKS } from "@/lib/jam-syllabus";

const OLD_DEFAULT_NAMES = [
  "Spoken English (1 hr)",
  "Exercise (45 min)",
  "Exam Study (1 hr)",
  "Exam Study (5 hrs)",
  "Read Book (1 page)",
  "Sleep before 11:30 PM",
];

const CORE_TASKS = [
  {
    name: "Wake up 4:30 AM",
    target: 1,
    unit: "target 04:30",
    xp: 20,
    category: "wakeup",
    inputType: "time",
    sortOrder: 1,
    subtasks: [],
  },
  {
    name: "Study (IIT JAM BT)",
    target: 1,
    unit: "Flexible hrs",
    xp: 50,
    category: "study",
    inputType: "boolean",
    sortOrder: 2,
    subtasks: DEFAULT_STUDY_SUBTASKS,
  },
  {
    name: "Fitness / Walking",
    target: 30,
    unit: "min",
    xp: 30,
    category: "fitness",
    inputType: "number",
    sortOrder: 3,
    subtasks: [],
  },
  {
    name: "Sleep Hours",
    target: 7,
    unit: "hrs",
    xp: 20,
    category: "sleep",
    inputType: "number",
    sortOrder: 4,
    subtasks: [],
  },
  {
    name: "Time with Him (10+ min)",
    target: 10,
    unit: "min",
    xp: 20,
    category: "love",
    inputType: "number",
    sortOrder: 5,
    subtasks: [],
  },
];

export async function GET() {
  try {
    await connectToDatabase();

    let user = await User.findOne({ name: "Thamizh" });

    if (!user) {
      user = await User.create({
        name: "Thamizh",
        email: "thamizh@example.com",
        password: "password123",
        level: 1,
        xp: 0,
        streak: 0,
        bestStreak: 0,
      });
    }

    // One-time friendly migration: deactivate legacy default tasks if present
    await Habit.updateMany(
      { user: user._id, name: { $in: OLD_DEFAULT_NAMES }, active: true },
      { $set: { active: false } }
    );

    // Ensure the 5 core tasks exist ONLY if the user hasn't explicitly initialized them yet
    const existingCount = await Habit.countDocuments({ user: user._id });
    const hasAnyCore = await Habit.exists({
      user: user._id,
      category: { $in: ["wakeup", "study", "fitness", "sleep", "love"] },
    });

    if (existingCount === 0 || !hasAnyCore) {
      for (const task of CORE_TASKS) {
        const existing = await Habit.findOne({ user: user._id, name: task.name });
        if (existing) {
          existing.active = true;
          existing.category = task.category;
          existing.inputType = task.inputType;
          existing.sortOrder = task.sortOrder;
          existing.unit = task.unit;
          existing.target = task.target;
          existing.xp = task.xp;
          if (task.subtasks.length > 0 && (!existing.subtasks || existing.subtasks.length === 0)) {
            existing.subtasks = task.subtasks;
          }
          await existing.save();
        } else {
          await Habit.create({ ...task, user: user._id, active: true });
        }
      }
    }

    const safeUser = await User.findById(user._id).select("-password");
    return NextResponse.json({ success: true, user: safeUser });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
