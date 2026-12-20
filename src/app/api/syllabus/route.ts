import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongoose";
import SyllabusProgress from "@/models/SyllabusProgress";
import User from "@/models/User";

export async function GET() {
  try {
    await connectToDatabase();
    const user = await User.findOne({ name: "Thamizh" });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const records = await SyllabusProgress.find({ user: user._id });
    return NextResponse.json({ success: true, records });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    await connectToDatabase();
    const user = await User.findOne({ name: "Thamizh" });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const body = await req.json();
    const topicId = String(body.topicId || "").trim();
    if (!topicId) {
      return NextResponse.json({ error: "topicId is required" }, { status: 400 });
    }

    const allowedStatuses = ["not_started", "in_progress", "done"];
    const update: any = {};
    if (allowedStatuses.includes(body.status)) update.status = body.status;
    if (body.revisions !== undefined) update.revisions = Math.max(0, Number(body.revisions) || 0);
    if (body.questionsSolved !== undefined) {
      update.questionsSolved = Math.max(0, Number(body.questionsSolved) || 0);
    }
    if (body.confidence !== undefined) {
      update.confidence = Math.min(5, Math.max(0, Number(body.confidence) || 0));
    }
    if (typeof body.weakArea === "boolean") update.weakArea = body.weakArea;
    if (typeof body.notes === "string") update.notes = body.notes;
    if (typeof body.lastStudied === "string") update.lastStudied = body.lastStudied;

    const record = await SyllabusProgress.findOneAndUpdate(
      { user: user._id, topicId },
      { $set: update },
      { new: true, upsert: true }
    );

    return NextResponse.json({ success: true, record });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
