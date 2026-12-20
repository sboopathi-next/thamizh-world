import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongoose";
import StudySession from "@/models/StudySession";
import SyllabusProgress from "@/models/SyllabusProgress";
import User from "@/models/User";
import { getTodayString } from "@/lib/utils-app";
import { getOrSyncDailyLog } from "@/lib/daily-log-helpers";

export async function GET() {
  try {
    await connectToDatabase();
    const user = await User.findOne({ name: "Thamizh" });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const today = getTodayString();
    const sessions = await StudySession.find({ user: user._id })
      .sort({ date: -1, createdAt: -1 })
      .limit(100);
    const todaySessions = sessions.filter((s) => s.date === today);
    const todayMinutes = todaySessions.reduce((a, s) => a + (s.duration || 0), 0);
    const todayQuestions = todaySessions.reduce((a, s) => a + (s.questionsSolved || 0), 0);
    const todayCorrect = todaySessions.reduce((a, s) => a + (s.questionsCorrect || 0), 0);
    const distinctSubjectsToday = [...new Set(todaySessions.map((s) => s.subject))];

    const dailyLog = await getOrSyncDailyLog(user._id, today);
    const weakTopics = await SyllabusProgress.find({ user: user._id, weakArea: true }).select(
      "topicId confidence notes"
    );

    return NextResponse.json({
      success: true,
      today,
      sessions,
      todayMinutes,
      todayQuestions,
      todayCorrect,
      distinctSubjectsToday,
      dailyLog,
      weakTopics,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await connectToDatabase();
    const body = await req.json();
    const user = await User.findOne({ name: "Thamizh" });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const date = body.date || getTodayString();
    const duration = Number(body.duration) || 0;
    if (duration <= 0) {
      return NextResponse.json({ error: "Duration must be greater than 0" }, { status: 400 });
    }

    const questionsSolved = Math.max(0, Number(body.questionsSolved) || 0);
    const questionsCorrect = Math.min(
      questionsSolved,
      Math.max(0, Number(body.questionsCorrect) || 0)
    );
    const confidence = Math.min(5, Math.max(1, Number(body.confidence) || 3));

    const session = await StudySession.create({
      user: user._id,
      subject: String(body.subject || "Biology"),
      topicId: String(body.topicId || ""),
      topic: String(body.topic || "").trim(),
      subtopic: String(body.subtopic || "").trim(),
      studyMode: String(body.studyMode || "Concept"),
      startTime: String(body.startTime || ""),
      duration,
      targetHours: Number(body.targetHours) || 1,
      questionsSolved,
      questionsCorrect,
      confidence,
      notes: String(body.notes || "").trim(),
      date,
    });

    // Automatically update syllabus topic progress stats if linked to a topicId
    if (body.topicId) {
      const existing = await SyllabusProgress.findOne({
        user: user._id,
        topicId: body.topicId,
      });
      const isRevision = body.studyMode === "Revision";
      if (existing) {
        if (existing.status === "not_started") existing.status = "in_progress";
        existing.questionsSolved = (existing.questionsSolved || 0) + questionsSolved;
        if (isRevision) existing.revisions = (existing.revisions || 0) + 1;
        existing.confidence = confidence;
        if (confidence <= 2) existing.weakArea = true;
        existing.lastStudied = date;
        await existing.save();
      } else {
        await SyllabusProgress.create({
          user: user._id,
          topicId: body.topicId,
          status: "in_progress",
          revisions: isRevision ? 1 : 0,
          questionsSolved,
          confidence,
          weakArea: confidence <= 2,
          lastStudied: date,
        });
      }
    }

    return NextResponse.json({ success: true, session });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
