import mongoose from "mongoose";

const StudySessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    subject: { type: String, required: true }, // Biology / Chemistry / Mathematics / Physics
    topicId: { type: String, default: "" },
    topic: { type: String, default: "" },
    subtopic: { type: String, default: "" },
    studyMode: { type: String, default: "Concept" }, // Concept / Formula Sheet / PYQ / NAT Drill / Revision
    startTime: { type: String, default: "" }, // optional e.g., "05:15"
    targetHours: { type: Number, default: 1 },
    duration: { type: Number, default: 0 }, // in minutes
    questionsSolved: { type: Number, default: 0 },
    questionsCorrect: { type: Number, default: 0 },
    confidence: { type: Number, default: 3 }, // 1-5
    notes: { type: String, default: "" }, // mistakes / doubts / experience
    date: { type: String, required: true }, // YYYY-MM-DD (IST)
  },
  { timestamps: true }
);

export default mongoose.models.StudySession ||
  mongoose.model("StudySession", StudySessionSchema);
