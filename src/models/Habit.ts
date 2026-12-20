import mongoose from "mongoose";

const SubtaskSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
  },
  { _id: false }
);

const HabitSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    target: { type: Number, required: true },
    unit: { type: String, required: true },
    xp: { type: Number, required: true }, // XP awarded per completion
    active: { type: Boolean, default: true },
    category: {
      type: String,
      enum: ["wakeup", "study", "fitness", "sleep", "love", "custom"],
      default: "custom",
    },
    inputType: {
      type: String,
      enum: ["boolean", "time", "number"],
      default: "boolean",
    },
    sortOrder: { type: Number, default: 10 },
    subtasks: { type: [SubtaskSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.Habit || mongoose.model("Habit", HabitSchema);
