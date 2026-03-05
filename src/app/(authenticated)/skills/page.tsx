"use client";

import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  useSkillLogs,
  useCreateSkillLog,
  useUpdateSkillLog,
  useDeleteSkillLog,
} from "@/hooks/use-api";
import {
  formatDate,
  getDateNDaysAgo,
  toISODate,
  groupBy,
  sum,
} from "@/lib/utils";
import type { SkillLog } from "@/lib/types";
import {
  Plus,
  Trash2,
  Pencil,
  Zap,
  Clock,
  Flame,
  BarChart3,
  ExternalLink,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const COLORS = [
  "#3b82f6",
  "#ef4444",
  "#22c55e",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#f97316",
  "#14b8a6",
  "#6366f1",
];

export default function SkillsPage() {
  const [range, setRange] = useState(30);
  const from = getDateNDaysAgo(range);
  const to = toISODate(new Date());

  const { data: skills, isLoading } = useSkillLogs({ from, to });
  const createSkill = useCreateSkillLog();
  const updateSkill = useUpdateSkillLog();
  const deleteSkill = useDeleteSkillLog();

  const [showCreate, setShowCreate] = useState(false);
  const [editingLog, setEditingLog] = useState<SkillLog | null>(null);

  const list = (skills as SkillLog[]) || [];

  // Stats
  const totalMinutes = useMemo(() => sum(list.map((s) => s.minutes)), [list]);
  const uniqueSkills = useMemo(
    () => [...new Set(list.map((s) => s.skill))],
    [list],
  );
  const activeDays = useMemo(() => {
    const days = new Set(list.map((s) => s.date));
    return days.size;
  }, [list]);

  // Streak calculation
  const streak = useMemo(() => {
    const days = [...new Set(list.map((s) => s.date))].sort().reverse();
    if (days.length === 0) return 0;
    const today = toISODate(new Date());
    const yesterday = getDateNDaysAgo(1);
    if (days[0] !== today && days[0] !== yesterday) return 0;
    let count = 1;
    for (let i = 1; i < days.length; i++) {
      const prev = new Date(days[i - 1]);
      const curr = new Date(days[i]);
      const diff = (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24);
      if (diff === 1) count++;
      else break;
    }
    return count;
  }, [list]);

  // Weekly chart data
  const weeklyData = useMemo(() => {
    const weeks: Record<string, number> = {};
    list.forEach((s) => {
      const d = new Date(s.date);
      const weekStart = new Date(d);
      weekStart.setDate(d.getDate() - d.getDay());
      const key = toISODate(weekStart);
      weeks[key] = (weeks[key] || 0) + s.minutes;
    });
    return Object.entries(weeks)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([week, minutes]) => ({
        week: new Date(week).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        minutes,
      }));
  }, [list]);

  // Skill breakdown for pie chart
  const skillBreakdown = useMemo(() => {
    const bySkill = groupBy(list, (s) => s.skill);
    return Object.entries(bySkill)
      .map(([skill, logs]) => ({
        name: skill,
        minutes: sum(logs.map((l) => l.minutes)),
      }))
      .sort((a, b) => b.minutes - a.minutes);
  }, [list]);

  // Streak calendar (last 30 days)
  const calendarDays = useMemo(() => {
    const logDates = new Set(list.map((s) => s.date));
    const days: { date: string; active: boolean; minutes: number }[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = getDateNDaysAgo(i);
      const dayLogs = list.filter((s) => s.date === d);
      days.push({
        date: d,
        active: logDates.has(d),
        minutes: sum(dayLogs.map((l) => l.minutes)),
      });
    }
    return days;
  }, [list]);

  return (
    <div className="space-y-6 page-enter">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight">
            Skills
          </h1>
          <p className="text-[14px] text-muted-foreground mt-0.5">
            Track daily learning and skill development
          </p>
        </div>
        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Log Skill
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Log Skill Practice</DialogTitle>
            </DialogHeader>
            <SkillForm
              onSubmit={(data) => {
                createSkill.mutate(data, {
                  onSuccess: () => setShowCreate(false),
                });
              }}
              isLoading={createSkill.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4 stagger-children">
        <Card className="card-interactive">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10">
              <Flame className="h-5 w-5 text-orange-500" />
            </div>
            <div>
              <p className="text-[20px] font-bold stat-value">{streak}</p>
              <p className="text-[11px] text-muted-foreground">Day streak</p>
            </div>
          </CardContent>
        </Card>
        <Card className="card-interactive">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10">
              <Clock className="h-5 w-5 text-blue-500" />
            </div>
            <div>
              <p className="text-[20px] font-bold stat-value">
                {Math.round(totalMinutes / 60)}h {totalMinutes % 60}m
              </p>
              <p className="text-[11px] text-muted-foreground">
                Total time ({range}d)
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="card-interactive">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
              <Zap className="h-5 w-5 text-amber-500" />
            </div>
            <div>
              <p className="text-[20px] font-bold stat-value">
                {uniqueSkills.length}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Skills practiced
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="card-interactive">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
              <BarChart3 className="h-5 w-5 text-emerald-500" />
            </div>
            <div>
              <p className="text-[20px] font-bold stat-value">{activeDays}</p>
              <p className="text-[11px] text-muted-foreground">Active days</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Streak Calendar */}
      <Card className="animate-fade-in">
        <CardHeader className="pb-3">
          <CardTitle className="text-[14px]">Activity (last 30 days)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1.5">
            {calendarDays.map((day) => (
              <div
                key={day.date}
                className={`h-8 w-8 rounded-sm flex items-center justify-center text-[10px] font-medium transition-colors ${
                  day.active
                    ? day.minutes >= 60
                      ? "bg-green-500 text-white"
                      : "bg-green-300 text-green-900 dark:bg-green-700 dark:text-green-100"
                    : "bg-muted"
                }`}
                title={`${day.date}: ${day.minutes}min`}
              >
                {new Date(day.date).getDate()}
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-3 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded-sm bg-muted inline-block" /> No
              activity
            </span>
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded-sm bg-green-300 dark:bg-green-700 inline-block" />{" "}
              &lt; 1 hour
            </span>
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded-sm bg-green-500 inline-block" />{" "}
              1+ hour
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Weekly Minutes Chart */}
        <Card className="card-interactive">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-[14px]">Weekly Minutes</CardTitle>
              <div className="flex gap-1">
                {[7, 30, 90].map((d) => (
                  <Button
                    key={d}
                    variant={range === d ? "default" : "outline"}
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => setRange(d)}
                  >
                    {d}d
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {weeklyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={weeklyData}>
                  <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <RechartsTooltip />
                  <Bar dataKey="minutes" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-[13px] text-muted-foreground py-10">
                No data for this period
              </p>
            )}
          </CardContent>
        </Card>

        {/* Skill Breakdown Pie */}
        <Card className="card-interactive">
          <CardHeader className="pb-3">
            <CardTitle className="text-[14px]">Skill Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            {skillBreakdown.length > 0 ? (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="50%" height={200}>
                  <PieChart>
                    <Pie
                      data={skillBreakdown}
                      dataKey="minutes"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                    >
                      {skillBreakdown.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-1.5">
                  {skillBreakdown.slice(0, 8).map((s, i) => (
                    <div
                      key={s.name}
                      className="flex items-center gap-2 text-[13px]"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: COLORS[i % COLORS.length] }}
                      />
                      <span className="truncate flex-1">{s.name}</span>
                      <span className="text-muted-foreground text-[11px] tabular-nums">
                        {Math.round(s.minutes / 60)}h
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-center text-[13px] text-muted-foreground py-10">
                No skills logged yet
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Logs */}
      <Card className="animate-fade-in">
        <CardHeader>
          <CardTitle className="text-[14px]">Recent Logs</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <p className="text-[13px] text-muted-foreground text-center py-8">
              No skill logs yet. Start logging your learning!
            </p>
          ) : (
            <div className="space-y-2">
              {list.slice(0, 20).map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between rounded-lg border p-3 transition-all hover:bg-muted/50"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[13px]">
                        {log.skill}
                      </span>
                      <Badge variant="secondary" className="text-xs">
                        {log.minutes} min
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      <span>{formatDate(log.date)}</span>
                      {log.notes && (
                        <span className="truncate">{log.notes}</span>
                      )}
                      {log.resource_url && (
                        <a
                          href={log.resource_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-blue-500 hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <ExternalLink className="h-3 w-3" /> Resource
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    <Dialog
                      open={editingLog?.id === log.id}
                      onOpenChange={(open) => {
                        if (!open) setEditingLog(null);
                      }}
                    >
                      <DialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setEditingLog(log)}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Edit Skill Log</DialogTitle>
                        </DialogHeader>
                        <SkillForm
                          defaultValues={log}
                          onSubmit={(data) => {
                            updateSkill.mutate(
                              { id: log.id, ...data },
                              {
                                onSuccess: () => setEditingLog(null),
                              },
                            );
                          }}
                          isLoading={updateSkill.isPending}
                        />
                      </DialogContent>
                    </Dialog>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => {
                        if (confirm("Delete this log?"))
                          deleteSkill.mutate(log.id);
                      }}
                    >
                      <Trash2 className="h-3 w-3 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ── Skill Form ──
function SkillForm({
  defaultValues,
  onSubmit,
  isLoading,
}: {
  defaultValues?: Partial<SkillLog>;
  onSubmit: (data: Record<string, unknown>) => void;
  isLoading: boolean;
}) {
  const [date, setDate] = useState(
    defaultValues?.date || toISODate(new Date()),
  );
  const [skill, setSkill] = useState(defaultValues?.skill || "");
  const [minutes, setMinutes] = useState(defaultValues?.minutes ?? 30);
  const [notes, setNotes] = useState(defaultValues?.notes || "");
  const [resourceUrl, setResourceUrl] = useState(
    defaultValues?.resource_url || "",
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ date, skill, minutes, notes, resource_url: resourceUrl });
      }}
      className="space-y-4"
    >
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="sDate">Date</Label>
          <Input
            id="sDate"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="sMinutes">Minutes</Label>
          <Input
            id="sMinutes"
            type="number"
            min={1}
            max={1440}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            required
          />
        </div>
      </div>
      <div>
        <Label htmlFor="sSkill">Skill</Label>
        <Input
          id="sSkill"
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
          placeholder="e.g. React, Python, Docker"
          required
        />
      </div>
      <div>
        <Label htmlFor="sNotes">Notes</Label>
        <Textarea
          id="sNotes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="What did you learn?"
        />
      </div>
      <div>
        <Label htmlFor="sUrl">Resource URL</Label>
        <Input
          id="sUrl"
          type="url"
          value={resourceUrl}
          onChange={(e) => setResourceUrl(e.target.value)}
          placeholder="https://..."
        />
      </div>
      <Button
        type="submit"
        className="w-full"
        disabled={isLoading || !skill || !date}
      >
        {isLoading ? "Saving..." : defaultValues ? "Update Log" : "Log Skill"}
      </Button>
    </form>
  );
}
