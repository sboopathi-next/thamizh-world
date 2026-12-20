import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongoose";
import StudySession from "@/models/StudySession";
import User from "@/models/User";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const { id } = await context.params;
    const user = await User.findOne({ name: "Thamizh" });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const deleted = await StudySession.findOneAndDelete({ _id: id, user: user._id });
    if (!deleted) return NextResponse.json({ error: "Session not found" }, { status: 404 });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
