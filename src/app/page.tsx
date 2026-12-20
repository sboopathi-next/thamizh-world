"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  Loader2,
  Sun,
  Moon,
  Heart,
  BookOpen,
  GraduationCap,
  Settings2,
} from "lucide-react";
import { getXPForLevel, getTodayQuote } from "@/lib/utils-app";
import { getTimeState } from "@/lib/time-theme";
import { JAM_BT_SYLLABUS } from "@/lib/jam-syllabus";
import TwinklingStars from "@/components/TwinklingStars";
import GreetingModal from "@/components/GreetingModal";
import TaskCard from "@/components/TaskCard";

export default function Home() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [dailyLog, setDailyLog] = useState<any>(null);
  const [studySummary, setStudySummary] = useState({ minutes: 0, subjects: 0, questions: 0 });
  const [syllabusDone, setSyllabusDone] = useState(0);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [timeState, setTimeState] = useState(getTimeState());
  const [isNightMode, setIsNightMode] = useState(false);
  const [showGreeting, setShowGreeting] = useState(false);

  useEffect(() => {
    const current = getTimeState();
    setTimeState(current);
    setIsNightMode(current.isNight);

    const interval = setInterval(() => {
      setTimeState(getTimeState());
    }, 60000);

    async function load() {
      await fetch("/api/init");
      const [dashRes, studyRes, sylRes] = await Promise.all([
        fetch("/api/dashboard"),
        fetch("/api/study"),
        fetch("/api/syllabus"),
      ]);
      const dashData = await dashRes.json();
      if (dashData.success) {
        setUser(dashData.user);
        setDailyLog(dashData.dailyLog);
      }
      const studyData = await studyRes.json();
      if (studyData.success) {
        setStudySummary({
          minutes: studyData.todayMinutes || 0,
          subjects: studyData.distinctSubjectsToday?.length || 0,
          questions: studyData.todayQuestions || 0,
        });
      }
      const sylData = await sylRes.json();
      if (sylData.success) {
        setSyllabusDone(
          (sylData.records || []).filter((r: any) => r.status === "done").length
        );
      }
      setLoading(false);
    }
    load();

    return () => clearInterval(interval);
  }, []);

  const toggleHabit = async (habitId: string, currentStatus: boolean) => {
    if (!dailyLog || !user) return;
    const newStatus = !currentStatus;

    setDailyLog((prev: any) => {
      if (!prev?.habits) return prev;
      return {
        ...prev,
        habits: prev.habits.map((h: any) => {
          const id = h.habit?._id ? h.habit._id : h.habit;
          return id === habitId ? { ...h, completed: newStatus } : h;
        }),
      };
    });

    const res = await fetch("/api/habits/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ logId: dailyLog._id, habitId, completed: newStatus }),
    });
    const data = await res.json();
    if (data.success) {
      setUser(data.user);
      setDailyLog(data.dailyLog);
      if (data.leveledUp) {
        setShowLevelUp(true);
        setTimeout(() => setShowLevelUp(false), 4000);
      }
    }
  };

  const updateLog = async (habitId: string, payload: any) => {
    if (!dailyLog) return;
    const res = await fetch("/api/habits/log", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ logId: dailyLog._id, habitId, ...payload }),
    });
    const data = await res.json();
    if (data.success) {
      setUser(data.user);
      setDailyLog(data.dailyLog);
      if (data.leveledUp) {
        setShowLevelUp(true);
        setTimeout(() => setShowLevelUp(false), 4000);
      }
    }
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="animate-spin text-primary w-12 h-12 mx-auto mb-4" />
          <p className="text-muted-foreground">Loading your world...</p>
        </div>
      </div>
    );

  if (!user) return <div className="p-12">Failed to connect. Check MongoDB.</div>;

  const targetXP = getXPForLevel(user.level);
  const progressPercent = Math.min((user.xp / targetXP) * 100, 100);
  const completedHabits = dailyLog?.habits?.filter((h: any) => h.completed).length || 0;
  const totalHabits = dailyLog?.habits?.length || 1;
  const syllabusPct = Math.round((syllabusDone / JAM_BT_SYLLABUS.length) * 100);

  return (
    <div
      className={`min-h-screen p-6 md:p-10 max-w-5xl mx-auto transition-colors duration-700 relative ${
        isNightMode ? "bg-[#0f0a1c] text-purple-100 dark" : ""
      }`}
    >
      {isNightMode && <TwinklingStars />}

      <AnimatePresence>
        {showLevelUp && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.5, y: 50 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.8, y: -30 }}
              className="bg-white/90 dark:bg-gray-900/90 p-10 rounded-3xl text-center shadow-2xl glass max-w-sm mx-4"
            >
              <motion.div
                className="text-6xl mb-4"
                animate={{ rotate: [0, 15, -15, 0] }}
                transition={{ repeat: Infinity, duration: 1 }}
              >
                🌸
              </motion.div>
              <h2 className="text-4xl font-bold text-primary mb-2">LEVEL UP!</h2>
              <p className="text-2xl font-semibold mb-2">Level {user.level} reached!</p>
              <p className="text-muted-foreground">You&apos;re unstoppable, Thamizh! 🔥</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <GreetingModal isOpen={showGreeting} onClose={() => setShowGreeting(false)} />

      {/* Header */}
      <header className="mb-8 flex justify-between items-start relative z-10 gap-3">
        <div>
          <p className="text-muted-foreground text-sm font-medium uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <span>{timeState.icon}</span>
            <span>
              {new Date().toLocaleDateString("en-IN", {
                weekday: "long",
                month: "long",
                day: "numeric",
                timeZone: "Asia/Kolkata",
              })}
            </span>
          </p>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            {timeState.greeting}
          </h1>
          <p className="text-muted-foreground text-base md:text-lg mt-1">
            {timeState.subtext} <span className="text-primary font-semibold">Thamizh</span> • IIT JAM BT 2027
          </p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => setShowGreeting(true)}
            title="Open Boopathi's Love & Congratulations Note"
            className="px-3 py-2 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 text-white font-semibold text-xs shadow-md shadow-pink-500/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-1.5"
          >
            <Heart size={14} fill="white" className="animate-pulse" />
            <span className="hidden sm:inline">Boopathi&apos;s Note</span>
          </button>

          <button
            onClick={() => setIsNightMode(!isNightMode)}
            title={isNightMode ? "Switch to Day Mode" : "Switch to Night Mode"}
            className={`p-2.5 rounded-2xl glass transition-all border flex items-center gap-2 text-xs font-semibold ${
              isNightMode
                ? "border-purple-500/40 bg-purple-950/40 text-purple-200 hover:bg-purple-900/50"
                : "border-primary/20 bg-primary/5 text-primary hover:bg-primary/10"
            }`}
          >
            {isNightMode ? (
              <Sun size={18} className="text-amber-300" />
            ) : (
              <Moon size={18} className="text-purple-500" />
            )}
            <span className="hidden sm:inline">
              {isNightMode ? "Day Theme" : "Night Theme"}
            </span>
          </button>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 relative z-10">
        {[
          {
            label: "Today's Tasks",
            value: `${completedHabits}/${totalHabits}`,
            sub: `${dailyLog?.score || 0}% complete`,
            color: "text-emerald-500",
            bg: isNightMode ? "bg-emerald-950/30" : "bg-emerald-50 dark:bg-emerald-950/20",
          },
          {
            label: "Study Today",
            value: `${(studySummary.minutes / 60).toFixed(1)}h`,
            sub: `${studySummary.subjects}/2 subjects • ${studySummary.questions} Qs`,
            color: "text-amber-500",
            bg: isNightMode ? "bg-amber-950/30" : "bg-amber-50 dark:bg-amber-950/20",
          },
          {
            label: "JAM Syllabus",
            value: `${syllabusPct}%`,
            sub: `${syllabusDone}/${JAM_BT_SYLLABUS.length} topics done`,
            color: "text-sky-500",
            bg: isNightMode ? "bg-sky-950/30" : "bg-sky-50 dark:bg-sky-950/20",
          },
          {
            label: "Level & XP",
            value: `Lv ${user.level}`,
            sub: `${Math.floor(user.xp)}/${targetXP} XP`,
            color: "text-primary",
            bg: isNightMode ? "bg-purple-900/30" : "bg-primary/10",
          },
        ].map((stat) => (
          <Card key={stat.label} className={`glass shadow-sm ${stat.bg} border-0`}>
            <CardContent className="p-4 text-center">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                {stat.label}
              </p>
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{stat.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions for IIT JAM BT */}
      <div className="grid sm:grid-cols-2 gap-3 mb-6 relative z-10">
        <Link
          href="/study"
          className="glass rounded-2xl p-4 border border-primary/20 hover:border-primary/40 transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 flex items-center justify-center">
              <BookOpen size={20} />
            </div>
            <div>
              <p className="font-semibold text-sm">Log Study Session & Daily Prompt</p>
              <p className="text-xs text-muted-foreground">
                Flexible hours, Qs/accuracy, 2-subject check & email export
              </p>
            </div>
          </div>
          <Badge variant="outline" className="border-amber-500/30 text-amber-600">
            Log
          </Badge>
        </Link>

        <Link
          href="/syllabus"
          className="glass rounded-2xl p-4 border border-primary/20 hover:border-primary/40 transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-600 flex items-center justify-center">
              <GraduationCap size={20} />
            </div>
            <div>
              <p className="font-semibold text-sm">IIT JAM BT 2027 Syllabus</p>
              <p className="text-xs text-muted-foreground">
                All 4 subjects & 6 official sections checklist
              </p>
            </div>
          </div>
          <Badge variant="outline" className="border-sky-500/30 text-sky-600">
            {syllabusPct}%
          </Badge>
        </Link>
      </div>

      {/* XP Bar */}
      <Card
        className={`glass shadow-sm mb-6 border-primary/20 relative z-10 ${
          isNightMode ? "bg-purple-950/20" : ""
        }`}
      >
        <CardContent className="p-4">
          <div className="flex justify-between items-center mb-2">
            <span className="font-semibold text-sm">
              Level {user.level} → {user.level + 1}
            </span>
            <Badge className="bg-primary/20 text-primary hover:bg-primary/30">
              {Math.floor(user.xp)} / {targetXP} XP
            </Badge>
          </div>
          <Progress value={progressPercent} className="h-2.5 bg-primary/15" />
        </CardContent>
      </Card>

      {/* Quote */}
      <div
        className={`glass rounded-2xl p-4 text-center italic text-primary/80 text-sm mb-6 border-primary/10 relative z-10 ${
          isNightMode ? "bg-purple-950/30 text-purple-200" : ""
        }`}
      >
        ✨ &ldquo;{getTodayQuote()}&rdquo;
      </div>

      {/* Today's Daily Tasks */}
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <CheckCircle2 className="text-primary" size={22} /> Today&apos;s Core Tasks
          </h2>
          <Link
            href="/habits"
            className="text-xs font-semibold text-primary flex items-center gap-1 hover:underline"
          >
            <Settings2 size={14} /> Add / Remove Tasks
          </Link>
        </div>

        <div className="grid gap-3">
          {dailyLog?.habits?.map((logItem: any) => {
            const habitId =
              typeof logItem.habit === "object" ? logItem.habit?._id : logItem.habit;
            return (
              <TaskCard
                key={habitId}
                logItem={logItem}
                isNightMode={isNightMode}
                onToggleComplete={toggleHabit}
                onUpdateLog={updateLog}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
