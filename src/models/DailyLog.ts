import mongoose from "mongoose";

const SubtaskLogSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    completed: { type: Boolean, default: false },
  },
  { _id: false }
);

const DailyLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // Format: YYYY-MM-DD (IST)
    habits: [
      {
        habit: { type: mongoose.Schema.Types.ObjectId, ref: "Habit" },
        progress: { type: Number, default: 0 },
        completed: { type: Boolean, default: false },
        loggedTime: { type: String, default: "" }, // e.g., "04:30" for wakeup
        loggedValue: { type: Number, default: null }, // e.g., hours slept, minutes spent
        note: { type: String, default: "" },
        subtasks: { type: [SubtaskLogSchema], default: [] },
      },
    ],
    tomorrowPlan: {
      subject1: { type: String, default: "" },
      topic1: { type: String, default: "" },
      subject2: { type: String, default: "" },
      topic2: { type: String, default: "" },
    },
    score: { type: Number, default: 0 }, // Percentage
    totalXP: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.models.DailyLog || mongoose.model("DailyLog", DailyLogSchema);
