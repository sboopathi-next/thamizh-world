import mongoose from "mongoose";

const SyllabusProgressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    topicId: { type: String, required: true },
    status: {
      type: String,
      enum: ["not_started", "in_progress", "done"],
      default: "not_started",
    },
    revisions: { type: Number, default: 0 },
    questionsSolved: { type: Number, default: 0 },
    confidence: { type: Number, default: 0 }, // 0 = unrated, 1-5
    weakArea: { type: Boolean, default: false },
    notes: { type: String, default: "" },
    lastStudied: { type: String, default: "" }, // YYYY-MM-DD
  },
  { timestamps: true }
);

SyllabusProgressSchema.index({ user: 1, topicId: 1 }, { unique: true });

export default mongoose.models.SyllabusProgress ||
  mongoose.model("SyllabusProgress", SyllabusProgressSchema);
