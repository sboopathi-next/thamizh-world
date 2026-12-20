"use client";
import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Search,
  CheckCircle2,
  Circle,
  Clock,
  AlertTriangle,
  Plus,
  BookOpen,
} from "lucide-react";
import {
  JAM_SUBJECTS,
  JAM_BT_SYLLABUS,
  type JamSubjectKey,
} from "@/lib/jam-syllabus";

type Status = "not_started" | "in_progress" | "done";

interface ProgressRecord {
  topicId: string;
  status: Status;
  revisions: number;
  questionsSolved: number;
  confidence: number;
  weakArea: boolean;
  notes: string;
  lastStudied: string;
}

const NEXT_STATUS: Record<Status, Status> = {
  not_started: "in_progress",
  in_progress: "done",
  done: "not_started",
};

export default function SyllabusPage() {
  const [loading, setLoading] = useState(true);
  const [progressMap, setProgressMap] = useState<Record<string, ProgressRecord>>({});
  const [subjectFilter, setSubjectFilter] = useState<JamSubjectKey | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | Status | "WEAK">("ALL");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      await fetch("/api/init");
      const r = await fetch("/api/syllabus");
      const d = await r.json();
      if (d.success) {
        const map: Record<string, ProgressRecord> = {};
        for (const rec of d.records || []) {
          map[rec.topicId] = rec;
        }
        setProgressMap(map);
      }
      setLoading(false);
    }
    load();
  }, []);

  const getRec = (topicId: string): ProgressRecord =>
    progressMap[topicId] || {
      topicId,
      status: "not_started",
      revisions: 0,
      questionsSolved: 0,
      confidence: 0,
      weakArea: false,
      notes: "",
      lastStudied: "",
    };

  const updateTopic = async (topicId: string, patch: Partial<ProgressRecord>) => {
    const prev = getRec(topicId);
    const optimistic = { ...prev, ...patch };
    setProgressMap((m) => ({ ...m, [topicId]: optimistic }));

    const res = await fetch("/api/syllabus", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topicId, ...patch }),
    });
    const data = await res.json();
    if (data.success && data.record) {
      setProgressMap((m) => ({ ...m, [topicId]: data.record }));
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return JAM_BT_SYLLABUS.filter((topic) => {
      if (subjectFilter !== "ALL" && topic.subject !== subjectFilter) return false;
      const rec = progressMap[topic.id];
      const st = rec?.status || "not_started";
      if (statusFilter === "WEAK" && !rec?.weakArea) return false;
      if (statusFilter !== "ALL" && statusFilter !== "WEAK" && st !== statusFilter) return false;
      if (q) {
        const hay = `${topic.title} ${topic.subtopics} ${topic.group} ${topic.section}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [subjectFilter, statusFilter, query, progressMap]);

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-primary w-10 h-10" />
      </div>
    );

  const totalDone = JAM_BT_SYLLABUS.filter(
    (t) => progressMap[t.id]?.status === "done"
  ).length;
  const totalInProgress = JAM_BT_SYLLABUS.filter(
    (t) => progressMap[t.id]?.status === "in_progress"
  ).length;
  const totalWeak = JAM_BT_SYLLABUS.filter((t) => progressMap[t.id]?.weakArea).length;
  const overallPct = Math.round((totalDone / JAM_BT_SYLLABUS.length) * 100);

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold mb-1">🎯 IIT JAM BT 2027 Syllabus</h1>
        <p className="text-muted-foreground text-sm">
          Master checklist from official <code>bt_2027_syllabus.pdf</code> — all 4 subjects & 6 sections.
        </p>
      </header>

      {/* Overall Progress */}
      <Card className="glass border-primary/20">
        <CardContent className="p-5">
          <div className="flex justify-between items-center mb-2">
            <span className="font-semibold">Overall Completion</span>
            <Badge className="bg-primary/20 text-primary text-sm px-3 py-1 font-bold">
              {totalDone} / {JAM_BT_SYLLABUS.length} ({overallPct}%)
            </Badge>
          </div>
          <Progress value={overallPct} className="h-3 mb-2" />
          <p className="text-xs text-muted-foreground">
            {totalInProgress} in progress • {totalWeak} marked as weak areas
          </p>
        </CardContent>
      </Card>

      {/* Per-Subject Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {JAM_SUBJECTS.map((s) => {
          const list = JAM_BT_SYLLABUS.filter((t) => t.subject === s.key);
          const done = list.filter((t) => progressMap[t.id]?.status === "done").length;
          const pct = Math.round((done / list.length) * 100);
          return (
            <button
              key={s.key}
              type="button"
              onClick={() =>
                setSubjectFilter(subjectFilter === s.key ? "ALL" : s.key)
              }
              className={`glass rounded-2xl p-4 text-left border transition-all ${
                subjectFilter === s.key
                  ? "border-primary ring-1 ring-primary/30"
                  : "border-transparent hover:border-primary/25"
              }`}
            >
              <Badge variant="outline" className={`${s.badgeClass} mb-2 text-[11px]`}>
                {s.shortLabel}
              </Badge>
              <p className="text-xl font-bold">{pct}%</p>
              <p className="text-[11px] text-muted-foreground">
                {done}/{list.length} topics • {s.sections}
              </p>
              <Progress value={pct} className="h-1.5 mt-2" />
            </button>
          );
        })}
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="text"
            placeholder="Search topics (e.g., PCR, ODE, optics, kinetics)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full glass border border-primary/20 rounded-xl pl-9 pr-3 py-2 text-sm bg-white/50 dark:bg-gray-900/40"
          />
        </div>
        {[
          { key: "ALL", label: "All" },
          { key: "not_started", label: "Todo" },
          { key: "in_progress", label: "In Progress" },
          { key: "done", label: "Done" },
          { key: "WEAK", label: `Weak (${totalWeak})` },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setStatusFilter(f.key as any)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
              statusFilter === f.key
                ? "bg-primary text-primary-foreground border-primary"
                : "glass border-primary/20 hover:bg-primary/10"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Topics List */}
      <div className="space-y-3">
        {filtered.map((topic) => {
          const rec = getRec(topic.id);
          const subjMeta = JAM_SUBJECTS.find((s) => s.key === topic.subject);
          const isExpanded = expandedId === topic.id;

          return (
            <div
              key={topic.id}
              className={`glass rounded-2xl p-4 border transition-all ${
                rec.status === "done"
                  ? "border-emerald-500/35 bg-emerald-500/5"
                  : rec.weakArea
                  ? "border-rose-500/35 bg-rose-500/5"
                  : "border-white/25"
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => updateTopic(topic.id, { status: NEXT_STATUS[rec.status] })}
                  title="Click to cycle: Todo → In Progress → Done"
                  className="mt-0.5 flex-shrink-0"
                >
                  {rec.status === "done" ? (
                    <CheckCircle2 size={22} className="text-emerald-500" />
                  ) : rec.status === "in_progress" ? (
                    <Clock size={22} className="text-amber-500" />
                  ) : (
                    <Circle size={22} className="text-muted-foreground/40 hover:text-primary" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <Badge variant="outline" className={`${subjMeta?.badgeClass || ""} text-[10px]`}>
                      {subjMeta?.shortLabel}
                    </Badge>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {topic.group}
                    </span>
                    {topic.tier && (
                      <Badge
                        variant="outline"
                        className={`text-[10px] ${
                          topic.tier === "Tier 1"
                            ? "border-rose-500/40 text-rose-600"
                            : topic.tier === "Tier 2"
                            ? "border-amber-500/40 text-amber-600"
                            : "border-slate-400/40 text-slate-600"
                        }`}
                      >
                        {topic.tier}
                      </Badge>
                    )}
                    {rec.revisions > 0 && (
                      <Badge variant="secondary" className="text-[10px]">
                        {rec.revisions} rev
                      </Badge>
                    )}
                    {rec.questionsSolved > 0 && (
                      <Badge variant="secondary" className="text-[10px]">
                        {rec.questionsSolved} Qs
                      </Badge>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : topic.id)}
                    className="text-left w-full"
                  >
                    <h3
                      className={`font-semibold text-sm md:text-base ${
                        rec.status === "done" ? "line-through text-muted-foreground" : ""
                      }`}
                    >
                      {topic.title}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{topic.subtopics}</p>
                  </button>

                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-primary/10 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateTopic(topic.id, { revisions: rec.revisions + 1 })}
                          className="px-2.5 py-1 rounded-lg glass border border-primary/20 text-xs font-semibold hover:bg-primary/10 flex items-center gap-1"
                        >
                          <Plus size={12} /> Revision ({rec.revisions})
                        </button>
                        <button
                          type="button"
                          onClick={() => updateTopic(topic.id, { weakArea: !rec.weakArea })}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1 ${
                            rec.weakArea
                              ? "bg-rose-500/15 border-rose-500/40 text-rose-600"
                              : "glass border-primary/20 hover:bg-rose-500/10"
                          }`}
                        >
                          <AlertTriangle size={12} /> {rec.weakArea ? "Weak Area" : "Mark Weak"}
                        </button>
                        <div className="flex items-center gap-1 text-xs">
                          <span className="text-muted-foreground ml-1">Conf:</span>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => updateTopic(topic.id, { confidence: n })}
                              className={`w-6 h-6 rounded-md text-[11px] font-bold ${
                                rec.confidence === n
                                  ? "bg-primary text-white"
                                  : "glass border border-primary/20 hover:bg-primary/10"
                              }`}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                        <Link
                          href={`/study?subject=${topic.subject}&topicId=${topic.id}`}
                          className="ml-auto text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                        >
                          <BookOpen size={12} /> Log Study
                        </Link>
                      </div>

                      <input
                        type="text"
                        placeholder="Add doubts, formulas to remember, or PYQ notes..."
                        defaultValue={rec.notes}
                        onBlur={(e) => {
                          if (e.target.value !== rec.notes) {
                            updateTopic(topic.id, { notes: e.target.value });
                          }
                        }}
                        className="w-full glass border border-primary/15 rounded-xl px-3 py-1.5 text-xs bg-white/40 dark:bg-gray-900/30"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <p className="text-center text-sm text-muted-foreground glass rounded-2xl p-8">
            No topics match your current filter.
          </p>
        )}
      </div>
    </div>
  );
}
