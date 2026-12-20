import DailyLog from "@/models/DailyLog";
import Habit from "@/models/Habit";
import { getXPForLevel } from "@/lib/utils-app";

export async function getOrSyncDailyLog(userId: any, date: string) {
  const activeHabits = await Habit.find({ user: userId, active: true }).sort({
    sortOrder: 1,
    createdAt: 1,
  });

  let dailyLog = await DailyLog.findOne({ user: userId, date });

  if (!dailyLog) {
    dailyLog = await DailyLog.create({
      user: userId,
      date,
      habits: activeHabits.map((h: any) => ({
        habit: h._id,
        completed: false,
        progress: 0,
        loggedTime: "",
        loggedValue: null,
        note: "",
        subtasks: (h.subtasks || []).map((st: any) => ({
          id: st.id,
          label: st.label,
          completed: false,
        })),
      })),
      score: 0,
      totalXP: 0,
    });
  } else {
    const activeIds = new Set(activeHabits.map((h: any) => h._id.toString()));
    let changed = false;

    // Remove entries for deactivated/deleted habits
    const filtered = dailyLog.habits.filter((item: any) => {
      const id = item.habit?._id ? item.habit._id.toString() : item.habit?.toString();
      if (!activeIds.has(id)) {
        changed = true;
        return false;
      }
      return true;
    });

    const existingIds = new Set(
      filtered.map((item: any) =>
        item.habit?._id ? item.habit._id.toString() : item.habit?.toString()
      )
    );

    // Sync subtasks on existing entries
    for (const item of filtered) {
      const id = item.habit?._id ? item.habit._id.toString() : item.habit?.toString();
      const habitDoc: any = activeHabits.find((h: any) => h._id.toString() === id);
      if (habitDoc && Array.isArray(habitDoc.subtasks)) {
        const currentSubtasks = Array.isArray(item.subtasks) ? item.subtasks : [];
        const currentMap = new Map(currentSubtasks.map((s: any) => [s.id, s]));
        const nextSubtasks = habitDoc.subtasks.map((s: any) => {
          const prev: any = currentMap.get(s.id);
          return {
            id: s.id,
            label: s.label,
            completed: prev ? Boolean(prev.completed) : false,
          };
        });
        if (JSON.stringify(nextSubtasks.map((s: any) => s.id + s.label)) !==
            JSON.stringify(currentSubtasks.map((s: any) => s.id + s.label))) {
          item.subtasks = nextSubtasks;
          changed = true;
        }
      }
    }

    // Add newly active habits
    for (const h of activeHabits as any[]) {
      if (!existingIds.has(h._id.toString())) {
        filtered.push({
          habit: h._id,
          completed: false,
          progress: 0,
          loggedTime: "",
          loggedValue: null,
          note: "",
          subtasks: (h.subtasks || []).map((st: any) => ({
            id: st.id,
            label: st.label,
            completed: false,
          })),
        });
        changed = true;
      }
    }

    // Sort according to activeHabits order
    const orderMap = new Map(activeHabits.map((h: any, idx: number) => [h._id.toString(), idx]));
    filtered.sort((a: any, b: any) => {
      const ida = a.habit?._id ? a.habit._id.toString() : a.habit?.toString();
      const idb = b.habit?._id ? b.habit._id.toString() : b.habit?.toString();
      return (orderMap.get(ida) ?? 99) - (orderMap.get(idb) ?? 99);
    });

    if (changed) {
      dailyLog.habits = filtered;
      const total = filtered.length;
      const done = filtered.filter((h: any) => h.completed).length;
      dailyLog.score = total > 0 ? Math.round((done / total) * 100) : 0;
      await dailyLog.save();
    }
  }

  return await DailyLog.findById(dailyLog._id).populate("habits.habit");
}

export async function applyUserXP(user: any, xpChange: number): Promise<boolean> {
  if (xpChange === 0) return false;
  user.xp += xpChange;

  let leveledUp = false;
  let requiredXP = getXPForLevel(user.level);
  while (user.xp >= requiredXP) {
    user.xp -= requiredXP;
    user.level += 1;
    leveledUp = true;
    requiredXP = getXPForLevel(user.level);
  }
  while (user.xp < 0 && user.level > 1) {
    user.level -= 1;
    requiredXP = getXPForLevel(user.level);
    user.xp += requiredXP;
  }
  if (user.xp < 0) user.xp = 0;

  await user.save();
  return leveledUp;
}
