"use client";
import { Suspense, useEffect, useState, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Plus,
  Clock,
  Target,
  Edit2,
  Trash2,
  Check,
  Copy,
  Mail,
  Download,
  Code2,
  AlertCircle,
  CheckCircle2,
  GraduationCap,
} from "lucide-react";
import {
  JAM_SUBJECTS,
  JAM_BT_SYLLABUS,
  JAM_TOPICS_BY_ID,
  STUDY_MODES,
  DAILY_EMAIL_RECIPIENTS,
  type JamSubjectKey,
} from "@/lib/jam-syllabus";
import { formatDateDDMMYYYY, getTodayString } from "@/lib/utils-app";

const APPS_SCRIPT_CODE = `function sendDailyJamLog() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const row = sheet.getRange(lastRow, 1, 1, 14).getValues()[0];
  const recipients = "${DAILY_EMAIL_RECIPIENTS.join(",")}";
  const subject = \`IIT JAM BT Daily Log - \${row[0]}\`;

  const body = \`
IIT JAM BT Daily Study Log
Date: \${row[0]}

--- SUBJECT 1 ---
Subject: \${row[1]}
Topic: \${row[2]}
Hours: \${row[3]}
Qs / Accuracy: \${row[4]}
Confidence (1-5): \${row[5]}
Experience / Mistakes: \${row[6]}

--- SUBJECT 2 ---
Subject: \${row[7]}
Topic: \${row[8]}
Hours: \${row[9]}
Qs / Accuracy: \${row[10]}
Confidence (1-5): \${row[11]}
Experience / Mistakes: \${row[12]}

--- TOMORROW ---
Plan: \${row[13]}
  \`.trim();

  MailApp.sendEmail(recipients, subject, body);
}`;

function StudyPageInner() {
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [today, setToday] = useState(getTodayString());
  const [sessions, setSessions] = useState<any[]>([]);
  const [dailyLog, setDailyLog] = useState<any>(null);
  const [weakTopics, setWeakTopics] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showScript, setShowScript] = useState(false);
  const [planSaved, setPlanSaved] = useState(false);

  const [targetHours, setTargetHours] = useState<number>(2);
  const [isEditingTarget, setIsEditingTarget] = useState(false);

  const [form, setForm] = useState({
    date: getTodayString(),
    subject: "Biology" as JamSubjectKey,
    topicId: "",
    topic: "",
    subtopic: "",
    startTime: "",
    duration: "60",
    studyMode: "Concept",
    questionsSolved: "0",
    questionsCorrect: "0",
    confidence: "3",
    notes: "",
  });

  const [tomorrowPlan, setTomorrowPlan] = useState({
    subject1: "Biology",
    topic1: "",
    subject2: "Mathematics",
    topic2: "",
  });

  useEffect(() => {
    const savedGoal = localStorage.getItem("thamizh_study_goal_hours");
    if (savedGoal) {
      const parsed = parseFloat(savedGoal);
      if (!isNaN(parsed) && parsed > 0) setTargetHours(parsed);
    }

    const qSubject = searchParams.get("subject") as JamSubjectKey | null;
    const qTopicId = searchParams.get("topicId");
    if (qSubject && JAM_SUBJECTS.some((s) => s.key === qSubject)) {
      const t = qTopicId ? JAM_TOPICS_BY_ID.get(qTopicId) : null;
      setForm((prev) => ({
        ...prev,
        subject: qSubject,
        topicId: t ? t.id : "",
        topic: t ? t.title : "",
        subtopic: t ? t.group : "",
      }));
      setShowAdd(true);
    }

    loadData();
  }, [searchParams]);

  async function loadData() {
    await fetch("/api/init");
    const r = await fetch("/api/study");
    const d = await r.json();
    if (d.success) {
      setToday(d.today);
      setSessions(d.sessions || []);
      setDailyLog(d.dailyLog);
      setWeakTopics(d.weakTopics || []);
      setForm((prev) => ({ ...prev, date: prev.date || d.today }));
      if (d.dailyLog?.tomorrowPlan) {
        setTomorrowPlan({
          subject1: d.dailyLog.tomorrowPlan.subject1 || "Biology",
          topic1: d.dailyLog.tomorrowPlan.topic1 || "",
          subject2: d.dailyLog.tomorrowPlan.subject2 || "Mathematics",
          topic2: d.dailyLog.tomorrowPlan.topic2 || "",
        });
      }
    }
    setLoading(false);
  }

  const saveTargetHours = (hours: number) => {
    if (hours <= 0) return;
    setTargetHours(hours);
    localStorage.setItem("thamizh_study_goal_hours", hours.toString());
    setIsEditingTarget(false);
  };

  const subjectTopics = useMemo(
    () => JAM_BT_SYLLABUS.filter((t) => t.subject === form.subject),
    [form.subject]
  );

  const todaySessions = useMemo(
    () => sessions.filter((s) => s.date === today),
    [sessions, today]
  );
  const todayMinutes = todaySessions.reduce((a, s) => a + (s.duration || 0), 0);
  const todayQuestions = todaySessions.reduce((a, s) => a + (s.questionsSolved || 0), 0);
  const todayCorrect = todaySessions.reduce((a, s) => a + (s.questionsCorrect || 0), 0);
  const distinctSubjectsToday = [...new Set(todaySessions.map((s) => s.subject))];

  const studyHabitEntry = useMemo(() => {
    return dailyLog?.habits?.find((h: any) => h.habit?.category === "study");
  }, [dailyLog]);

  const toggleSubtask = async (subtaskId: string, current: boolean) => {
    if (!dailyLog || !studyHabitEntry) return;
    const habitId = studyHabitEntry.habit?._id || studyHabitEntry.habit;
    const res = await fetch("/api/habits/log", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        logId: dailyLog._id,
        habitId,
        subtaskId,
        subtaskCompleted: !current,
      }),
    });
    const data = await res.json();
    if (data.success) setDailyLog(data.dailyLog);
  };

  const logSession = async () => {
    if (isSubmitting || !form.duration || Number(form.duration) <= 0) return;
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/study", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          duration: Number(form.duration),
          targetHours,
          questionsSolved: Number(form.questionsSolved) || 0,
          questionsCorrect: Number(form.questionsCorrect) || 0,
          confidence: Number(form.confidence) || 3,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSessions((prev) => [data.session, ...prev]);
        setForm({
          date: today,
          subject: form.subject,
          topicId: "",
          topic: "",
          subtopic: "",
          startTime: "",
          duration: "60",
          studyMode: "Concept",
          questionsSolved: "0",
          questionsCorrect: "0",
          confidence: "3",
          notes: "",
        });
        setShowAdd(false);
        // Refresh weak topics list
        loadData();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteSession = async (id: string) => {
    if (!confirm("Delete this study session?")) return;
    const res = await fetch(`/api/study/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) {
      setSessions((prev) => prev.filter((s) => s._id !== id));
    }
  };

  const saveTomorrowPlan = async () => {
    if (!dailyLog) return;
    const res = await fetch("/api/habits/log", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ logId: dailyLog._id, tomorrowPlan }),
    });
    const data = await res.json();
    if (data.success) {
      setDailyLog(data.dailyLog);
      setPlanSaved(true);
      setTimeout(() => setPlanSaved(false), 2000);
    }
  };

  const generatePrompt = () => {
    const getHabitInfo = (cat: string) =>
      dailyLog?.habits?.find((h: any) => h.habit?.category === cat);

    const wakeup = getHabitInfo("wakeup");
    const sleep = getHabitInfo("sleep");
    const fitness = getHabitInfo("fitness");
    const love = getHabitInfo("love");
    const subtasks: any[] = studyHabitEntry?.subtasks || [];

    const fmtSession = (s: any, label: string) => {
      if (!s) return `* **${label}:** [Not logged yet]`;
      const hrs = (s.duration / 60).toFixed(2).replace(/\.00$/, "");
      const acc =
        s.questionsSolved > 0
          ? `${s.questionsSolved} solved, ${s.questionsCorrect} correct (${Math.round(
              (s.questionsCorrect / s.questionsSolved) * 100
            )}%)`
          : "0 solved";
      return [
        `* **${label}:** ${s.subject}`,
        `  * **Topic & Subtopic:** ${s.topic || "General"}${s.subtopic ? ` — ${s.subtopic}` : ""}`,
        `  * **Time Spent:** ${hrs} hrs (${s.duration} min)${s.startTime ? ` @ ${s.startTime}` : ""}`,
        `  * **Study Mode:** ${s.studyMode}`,
        `  * **Questions Solved & Accuracy:** ${acc}`,
        `  * **Confidence (1–5):** ${s.confidence}/5`,
        `  * **Mistakes / Doubts / Experience:** ${s.notes || "—"}`,
      ].join("\n");
    };

    const weakList = weakTopics
      .map((w) => JAM_TOPICS_BY_ID.get(w.topicId)?.title || w.topicId)
      .slice(0, 10)
      .join("; ");

    return [
      `**IIT JAM BT — Daily Study Log Entry**`,
      `* **Date:** ${formatDateDDMMYYYY(today)}`,
      `* **Wake-up Time (target 4:30 AM):** ${wakeup?.loggedTime || (wakeup?.completed ? "Done" : "Not logged")}`,
      `* **Sleep Hours:** ${sleep?.loggedValue != null ? `${sleep.loggedValue} hrs` : "Not logged"}`,
      `* **Fitness / Walking:** ${fitness?.loggedValue != null ? `${fitness.loggedValue} min` : fitness?.completed ? "Done" : "Not logged"}${fitness?.note ? ` (${fitness.note})` : ""}`,
      `* **Time with Him (10+ min):** ${love?.loggedValue != null ? `${love.loggedValue} min` : love?.completed ? "Yes (10+ min)" : "Not logged"}${love?.note ? ` (${love.note})` : ""}`,
      `* **Study Subtasks:** ${subtasks.map((st) => `${st.completed ? "[x]" : "[ ]"} ${st.label}`).join(" | ") || "—"}`,
      ``,
      fmtSession(todaySessions[0], "Subject 1 (min 1)"),
      ``,
      fmtSession(todaySessions[1], "Subject 2 (min 1)"),
      todaySessions.length > 2
        ? `\n${todaySessions
            .slice(2)
            .map((s, i) => fmtSession(s, `Optional Subject ${i + 3}`))
            .join("\n\n")}`
        : `* **Optional Subject 3:** [None]`,
      ``,
      `* **Tomorrow's 2 Planned Subjects & Topics:** 1. ${tomorrowPlan.subject1}: ${tomorrowPlan.topic1 || "..."} | 2. ${tomorrowPlan.subject2}: ${tomorrowPlan.topic2 || "..."}`,
      weakList ? `* **Current Weak Areas:** ${weakList}` : "",
      ``,
      `**Task for AI:** Check that I logged at least 2 distinct subjects (${distinctSubjectsToday.length}/2 logged), summarize today's progress, update my weak-area list, and format a clean daily email body ready to send to ${DAILY_EMAIL_RECIPIENTS.join(" and ")}.`,
    ]
      .filter((line) => line !== undefined)
      .join("\n");
  };

  const copyPrompt = async () => {
    await navigator.clipboard.writeText(generatePrompt());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const openEmail = () => {
    const subject = encodeURIComponent(`IIT JAM BT Daily Log - ${formatDateDDMMYYYY(today)}`);
    const body = encodeURIComponent(generatePrompt().replace(/\*\*/g, ""));
    window.location.href = `mailto:${DAILY_EMAIL_RECIPIENTS.join(",")}?subject=${subject}&body=${body}`;
  };

  const downloadCsvRow = () => {
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const s1 = todaySessions[0];
    const s2 = todaySessions[1];
    const headers = [
      "Date",
      "Subject 1",
      "Topic 1",
      "Hours 1",
      "Qs/Accuracy 1",
      "Confidence 1",
      "Notes/Experience 1",
      "Subject 2",
      "Topic 2",
      "Hours 2",
      "Qs/Accuracy 2",
      "Confidence 2",
      "Notes/Experience 2",
      "Tomorrow's Plan",
    ];
    const row = [
      formatDateDDMMYYYY(today),
      s1?.subject || "",
      s1 ? `${s1.topic}${s1.subtopic ? ` - ${s1.subtopic}` : ""}` : "",
      s1 ? (s1.duration / 60).toFixed(2) : "",
      s1 ? `${s1.questionsSolved} solved, ${s1.questionsCorrect} correct` : "",
      s1?.confidence || "",
      s1?.notes || "",
      s2?.subject || "",
      s2 ? `${s2.topic}${s2.subtopic ? ` - ${s2.subtopic}` : ""}` : "",
      s2 ? (s2.duration / 60).toFixed(2) : "",
      s2 ? `${s2.questionsSolved} solved, ${s2.questionsCorrect} correct` : "",
      s2?.confidence || "",
      s2?.notes || "",
      `1. ${tomorrowPlan.subject1}: ${tomorrowPlan.topic1} | 2. ${tomorrowPlan.subject2}: ${tomorrowPlan.topic2}`,
    ];
    const csv = `${headers.map(esc).join(",")}\n${row.map(esc).join(",")}\n`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `jam-bt-log-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-primary w-10 h-10" />
      </div>
    );

  const targetMinutes = targetHours * 60;
  const overallProgressPct = Math.min(Math.round((todayMinutes / targetMinutes) * 100), 100);
  const accuracyPct = todayQuestions > 0 ? Math.round((todayCorrect / todayQuestions) * 100) : 0;

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-4xl mx-auto space-y-6">
      <header className="flex flex-wrap justify-between items-end gap-3">
        <div>
          <h1 className="text-3xl font-bold mb-1">📚 IIT JAM BT Study Log</h1>
          <p className="text-muted-foreground text-sm">
            Flexible hours & times • Link sessions to syllabus topics • Export daily prompt & email.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/syllabus"
            className="flex items-center gap-1.5 glass border border-primary/20 px-3.5 py-2.5 rounded-xl text-sm font-semibold hover:bg-primary/10"
          >
            <GraduationCap size={16} /> Syllabus
          </Link>
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="flex items-center gap-1.5 bg-primary text-primary-foreground px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors"
          >
            <Plus size={16} /> Log Session
          </button>
        </div>
      </header>

      {/* 2-Subject Minimum Status Banner */}
      <div
        className={`rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-2 ${
          distinctSubjectsToday.length >= 2
            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200"
            : "bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-200"
        }`}
      >
        <div className="flex items-center gap-2 text-sm font-semibold">
          {distinctSubjectsToday.length >= 2 ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertCircle size={18} />
          )}
          <span>
            Distinct subjects logged today: {distinctSubjectsToday.length} / 2 minimum
            {distinctSubjectsToday.length > 0 && ` (${distinctSubjectsToday.join(", ")})`}
          </span>
        </div>
        <span className="text-xs font-medium">
          {todayQuestions} Qs solved ({accuracyPct}% accuracy)
        </span>
      </div>

      {/* Study Subtasks Card */}
      {studyHabitEntry && (
        <Card className="glass border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Today&apos;s Study Subtasks</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {(studyHabitEntry.subtasks || []).map((st: any) => (
              <button
                key={st.id}
                type="button"
                onClick={() => toggleSubtask(st.id, st.completed)}
                className={`px-3.5 py-2 rounded-xl text-sm font-medium border flex items-center gap-2 transition-all ${
                  st.completed
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                    : "glass border-primary/20 hover:bg-primary/10"
                }`}
              >
                <span
                  className={`w-4 h-4 rounded border flex items-center justify-center ${
                    st.completed ? "bg-emerald-500 border-emerald-500 text-white" : "border-muted-foreground/40"
                  }`}
                >
                  {st.completed && <Check size={11} />}
                </span>
                {st.label}
              </button>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Add Session Form */}
      {showAdd && (
        <Card className="glass border-primary/30">
          <CardHeader>
            <CardTitle className="text-lg">Log Flexible Study Session</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold block mb-1">Subject</label>
                <select
                  value={form.subject}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      subject: e.target.value as JamSubjectKey,
                      topicId: "",
                      topic: "",
                      subtopic: "",
                    })
                  }
                  className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/60 dark:bg-gray-900/40"
                >
                  {JAM_SUBJECTS.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Date</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/60 dark:bg-gray-900/40"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Start Time (optional)</label>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/60 dark:bg-gray-900/40"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold block mb-1">Syllabus Topic</label>
                <select
                  value={form.topicId}
                  onChange={(e) => {
                    const tid = e.target.value;
                    const t = JAM_TOPICS_BY_ID.get(tid);
                    setForm({
                      ...form,
                      topicId: tid,
                      topic: t ? t.title : form.topic,
                      subtopic: t ? t.group : form.subtopic,
                    });
                  }}
                  className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/60 dark:bg-gray-900/40"
                >
                  <option value="">— Pick from IIT JAM BT checklist —</option>
                  {subjectTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      [{t.group}] {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Subtopic / Custom Topic</label>
                <input
                  type="text"
                  placeholder="e.g., Michaelis-Menten kinetics"
                  value={form.subtopic}
                  onChange={(e) => setForm({ ...form, subtopic: e.target.value })}
                  className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/60 dark:bg-gray-900/40"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">Time Spent (minutes — flexible)</label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min="1"
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  className="w-28 glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/60 dark:bg-gray-900/40"
                />
                <span className="text-xs text-muted-foreground mr-2">
                  ({(Number(form.duration || 0) / 60).toFixed(2).replace(/\.00$/, "")} hrs)
                </span>
                {[
                  { label: "15m", val: "15" },
                  { label: "30m", val: "30" },
                  { label: "45m", val: "45" },
                  { label: "1h", val: "60" },
                  { label: "1.5h", val: "90" },
                  { label: "2h", val: "120" },
                  { label: "3h", val: "180" },
                ].map((preset) => (
                  <button
                    key={preset.val}
                    type="button"
                    onClick={() => setForm({ ...form, duration: preset.val })}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                      form.duration === preset.val
                        ? "bg-primary text-primary-foreground border-primary"
                        : "glass border-primary/20 hover:bg-primary/10"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-xs font-semibold block mb-1">Study Mode</label>
                <select
                  value={form.studyMode}
                  onChange={(e) => setForm({ ...form, studyMode: e.target.value })}
                  className="w-full glass border border-primary/20 rounded-xl px-2.5 py-2 text-sm bg-white/60 dark:bg-gray-900/40"
                >
                  {STUDY_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Qs Solved</label>
                <input
                  type="number"
                  min="0"
                  value={form.questionsSolved}
                  onChange={(e) => setForm({ ...form, questionsSolved: e.target.value })}
                  className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/60 dark:bg-gray-900/40"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Qs Correct</label>
                <input
                  type="number"
                  min="0"
                  value={form.questionsCorrect}
                  onChange={(e) => setForm({ ...form, questionsCorrect: e.target.value })}
                  className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/60 dark:bg-gray-900/40"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Confidence (1–5)</label>
                <select
                  value={form.confidence}
                  onChange={(e) => setForm({ ...form, confidence: e.target.value })}
                  className="w-full glass border border-primary/20 rounded-xl px-2.5 py-2 text-sm bg-white/60 dark:bg-gray-900/40"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} / 5
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">
                Mistakes / Doubts / Experience
              </label>
              <textarea
                rows={2}
                placeholder="What tripped me up, key takeaway, or mood/focus level..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full glass border border-primary/20 rounded-xl px-3 py-2 text-sm bg-white/60 dark:bg-gray-900/40 resize-none"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={logSession}
                disabled={isSubmitting || !form.duration}
                className="flex-1 bg-primary text-primary-foreground py-2.5 rounded-xl text-sm font-semibold hover:bg-primary/90 disabled:opacity-50"
              >
                {isSubmitting ? "Saving..." : "Save Study Session"}
              </button>
              <button
                onClick={() => setShowAdd(false)}
                className="px-4 py-2.5 glass border border-primary/20 rounded-xl text-sm"
              >
                Cancel
              </button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Today's Total Study & Editable Target */}
      <Card className="glass border-primary/20">
        <CardContent className="p-5">
          <div className="flex justify-between items-center mb-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold">Today&apos;s Total Study</span>
              <button
                onClick={() => setIsEditingTarget(!isEditingTarget)}
                className="text-primary hover:text-primary/80 text-xs flex items-center gap-1 font-medium underline"
              >
                <Edit2 size={12} /> Edit Goal
              </button>
            </div>
            <Badge className="bg-primary/20 text-primary text-sm px-3 py-1 font-bold">
              {Math.floor(todayMinutes / 60)}h {todayMinutes % 60}m
            </Badge>
          </div>
          <Progress value={overallProgressPct} className="h-3 mt-3 mb-2" />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Progress: {overallProgressPct}%</span>
            <span>
              Flexible Target: <strong>{targetHours} hrs</strong> ({targetMinutes} min)
            </span>
          </div>

          {isEditingTarget && (
            <div className="mt-4 p-3 glass rounded-xl border border-primary/20 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold flex items-center gap-1.5">
                <Target size={14} className="text-primary" /> Daily Target:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[0.5, 1, 1.5, 2, 3, 4, 5].map((hrs) => (
                  <button
                    key={hrs}
                    onClick={() => saveTargetHours(hrs)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                      targetHours === hrs
                        ? "bg-primary text-white"
                        : "glass border border-primary/25 hover:bg-primary/10"
                    }`}
                  >
                    {hrs}h
                  </button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Subject Breakdown Today */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {JAM_SUBJECTS.map((subj) => {
          const mins = todaySessions
            .filter((s) => s.subject === subj.key)
            .reduce((a, s) => a + (s.duration || 0), 0);
          const qs = todaySessions
            .filter((s) => s.subject === subj.key)
            .reduce((a, s) => a + (s.questionsSolved || 0), 0);
          return (
            <Card key={subj.key} className="glass border-0">
              <CardContent className="p-4 text-center">
                <Badge variant="outline" className={`${subj.badgeClass} mb-2`}>
                  {subj.shortLabel}
                </Badge>
                <p className="text-xl font-bold">
                  {Math.floor(mins / 60)}h {mins % 60}m
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{qs} Qs solved</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Tomorrow's 2 Planned Subjects */}
      <Card className="glass border-primary/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Tomorrow&apos;s 2 Planned Subjects & Topics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="flex gap-2">
              <select
                value={tomorrowPlan.subject1}
                onChange={(e) => setTomorrowPlan({ ...tomorrowPlan, subject1: e.target.value })}
                className="w-32 glass border border-primary/20 rounded-xl px-2 py-2 text-xs bg-white/60 dark:bg-gray-900/40"
              >
                {JAM_SUBJECTS.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.shortLabel}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Topic 1..."
                value={tomorrowPlan.topic1}
                onChange={(e) => setTomorrowPlan({ ...tomorrowPlan, topic1: e.target.value })}
                className="flex-1 glass border border-primary/20 rounded-xl px-3 py-2 text-xs bg-white/60 dark:bg-gray-900/40"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={tomorrowPlan.subject2}
                onChange={(e) => setTomorrowPlan({ ...tomorrowPlan, subject2: e.target.value })}
                className="w-32 glass border border-primary/20 rounded-xl px-2 py-2 text-xs bg-white/60 dark:bg-gray-900/40"
              >
                {JAM_SUBJECTS.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.shortLabel}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Topic 2..."
                value={tomorrowPlan.topic2}
                onChange={(e) => setTomorrowPlan({ ...tomorrowPlan, topic2: e.target.value })}
                className="flex-1 glass border border-primary/20 rounded-xl px-3 py-2 text-xs bg-white/60 dark:bg-gray-900/40"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={saveTomorrowPlan}
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90"
          >
            {planSaved ? "✅ Plan Saved!" : "Save Tomorrow's Plan"}
          </button>
        </CardContent>
      </Card>

      {/* Daily Log Prompt & Email Export */}
      <Card className="glass border-primary/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Daily Log Summary & Free Email Export</CardTitle>
          <p className="text-xs text-muted-foreground">
            Recipients: {DAILY_EMAIL_RECIPIENTS.join(", ")}
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copyPrompt}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied!" : "Copy Daily Prompt"}
            </button>
            <button
              type="button"
              onClick={openEmail}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass border border-primary/25 text-xs font-semibold hover:bg-primary/10"
            >
              <Mail size={14} /> Open in Email
            </button>
            <button
              type="button"
              onClick={downloadCsvRow}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass border border-primary/25 text-xs font-semibold hover:bg-primary/10"
            >
              <Download size={14} /> Download Sheets CSV
            </button>
            <button
              type="button"
              onClick={() => setShowScript(!showScript)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass border border-primary/25 text-xs font-semibold hover:bg-primary/10"
            >
              <Code2 size={14} /> {showScript ? "Hide" : "Show"} Apps Script
            </button>
          </div>

          <pre className="text-[11px] whitespace-pre-wrap rounded-xl p-3 bg-white/50 dark:bg-gray-900/50 border border-primary/15 max-h-64 overflow-auto">
            {generatePrompt()}
          </pre>

          {showScript && (
            <div className="space-y-2 pt-2">
              <p className="text-xs text-muted-foreground">
                Paste in <strong>Google Sheets → Extensions → Apps Script</strong>, save, run once to
                grant Gmail permission, and add a daily trigger (9:00 PM – 10:00 PM IST):
              </p>
              <pre className="text-[11px] whitespace-pre-wrap rounded-xl p-3 bg-gray-950 text-emerald-300 overflow-auto max-h-64">
                {APPS_SCRIPT_CODE}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Sessions */}
      <div>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <Clock size={18} className="text-primary" /> Recent Study Sessions
        </h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground glass rounded-xl p-6 text-center">
            No study sessions logged yet. Click &ldquo;Log Session&rdquo; to add your first entry!
          </p>
        ) : (
          <div className="space-y-2">
            {sessions.slice(0, 20).map((s) => {
              const meta = JAM_SUBJECTS.find((j) => j.key === s.subject);
              const acc =
                s.questionsSolved > 0
                  ? `${s.questionsCorrect}/${s.questionsSolved} Qs (${Math.round(
                      (s.questionsCorrect / s.questionsSolved) * 100
                    )}%)`
                  : null;
              return (
                <div
                  key={s._id}
                  className="glass rounded-xl p-4 border border-white/25 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className={meta?.badgeClass || ""}>
                        {s.subject}
                      </Badge>
                      <span className="font-semibold text-sm">
                        {s.topic || s.subtopic || "General Study"}
                      </span>
                      {s.studyMode && (
                        <Badge variant="secondary" className="text-[11px]">
                          {s.studyMode}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatDateDDMMYYYY(s.date)}
                      {s.startTime ? ` • ${s.startTime}` : ""}
                      {s.subtopic && s.topic ? ` • ${s.subtopic}` : ""}
                      {acc ? ` • ${acc}` : ""}
                      {` • Confidence ${s.confidence || 3}/5`}
                    </p>
                    {s.notes && (
                      <p className="text-xs text-foreground/80 italic">&ldquo;{s.notes}&rdquo;</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge variant="secondary" className="font-semibold">
                      {s.duration}m
                    </Badge>
                    <button
                      type="button"
                      onClick={() => deleteSession(s._id)}
                      className="p-1 text-muted-foreground hover:text-rose-500"
                      title="Delete session"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function StudyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="animate-spin text-primary w-10 h-10" />
        </div>
      }
    >
      <StudyPageInner />
    </Suspense>
  );
}
