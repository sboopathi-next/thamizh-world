import mongoose from "mongoose";

const ActivitySchema = new mongoose.Schema(
  {
    type: { type: String, required: true }, // Walking, Exercise, Running, Yoga, Stretching, Cycling, Other
    minutes: { type: Number, required: true },
    steps: { type: Number, default: 0 },
    distanceKm: { type: Number, default: 0 },
    notes: { type: String, default: "" },
  },
  { _id: true }
);

const FitnessLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD (IST)
    workoutMinutes: { type: Number, default: 0 },
    walkingMinutes: { type: Number, default: 0 },
    steps: { type: Number, default: 0 },
    distanceKm: { type: Number, default: 0 },
    calories: { type: Number, default: 0 },
    waterLiters: { type: Number, default: 0 },
    weight: { type: Number }, // optional
    notes: { type: String, default: "" },
    activities: { type: [ActivitySchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.FitnessLog ||
  mongoose.model("FitnessLog", FitnessLogSchema);
