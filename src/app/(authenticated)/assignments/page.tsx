"use client";

import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useAssignments,
  useCreateAssignment,
  useUpdateAssignment,
  useDeleteAssignment,
} from "@/hooks/use-api";
import { formatDate, daysUntil, groupBy } from "@/lib/utils";
import type {
  Assignment,
  AssignmentStatus,
  AssignmentPriority,
} from "@/lib/types";
import {
  Plus,
  Calendar,
  Filter,
  Trash2,
  Pencil,
  CheckCircle2,
  Clock,
  AlertTriangle,
  BookOpen,
} from "lucide-react";

const statusLabels: Record<AssignmentStatus, string> = {
  not_started: "Not Started",
  in_progress: "In Progress",
  completed: "Completed",
  submitted: "Submitted",
  graded: "Graded",
};

const statusColors: Record<AssignmentStatus, string> = {
  not_started:
    "bg-gray-100 text-gray-600 dark:bg-gray-800/60 dark:text-gray-400",
  in_progress:
    "bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300",
  completed:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300",
  submitted:
    "bg-violet-100 text-violet-700 dark:bg-violet-900/60 dark:text-violet-300",
  graded:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300",
};

const priorityLabels: Record<AssignmentPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

const priorityColors: Record<AssignmentPriority, string> = {
  low: "bg-gray-100 text-gray-600 dark:bg-gray-800/60 dark:text-gray-400",
  medium: "bg-blue-100 text-blue-600 dark:bg-blue-900/60 dark:text-blue-400",
  high: "bg-amber-100 text-amber-600 dark:bg-amber-900/60 dark:text-amber-400",
  urgent: "bg-red-100 text-red-600 dark:bg-red-900/60 dark:text-red-400",
};

export default function AssignmentsPage() {
  const [semester, setSemester] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(
    null,
  );

  const params: Record<string, string> = {};
  if (semester) params.semester = semester;
  if (statusFilter) params.status = statusFilter;
  if (priorityFilter) params.priority = priorityFilter;

  const { data: assignments, isLoading } = useAssignments(
    Object.keys(params).length > 0 ? params : undefined,
  );
  const createAssignment = useCreateAssignment();
  const updateAssignment = useUpdateAssignment();
  const deleteAssignment = useDeleteAssignment();

  const list = (assignments as Assignment[]) || [];

  const semesters = useMemo(() => {
    const all = list.map((a) => a.semester);
    return [...new Set(all)].sort();
  }, [list]);

  const grouped = useMemo(() => groupBy(list, (a) => a.module), [list]);

  const upcomingCount = list.filter(
    (a) =>
      a.due_date &&
      daysUntil(a.due_date) >= 0 &&
      daysUntil(a.due_date) <= 7 &&
      a.status !== "completed" &&
      a.status !== "submitted" &&
      a.status !== "graded",
  ).length;

  const overdueCount = list.filter(
    (a) =>
      a.due_date &&
      daysUntil(a.due_date) < 0 &&
      a.status !== "completed" &&
      a.status !== "submitted" &&
      a.status !== "graded",
  ).length;

  return (
    <div className="space-y-6 page-enter">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight">
            Assignments
          </h1>
          <p className="text-[14px] text-muted-foreground mt-0.5">
            Track semester assignments and deadlines
          </p>
        </div>
        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> New Assignment
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create Assignment</DialogTitle>
            </DialogHeader>
            <AssignmentForm
              semesters={semesters}
              onSubmit={(data) => {
                createAssignment.mutate(data, {
                  onSuccess: () => setShowCreate(false),
                });
              }}
              isLoading={createAssignment.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Row */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4 stagger-children">
        <Card className="card-interactive">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10">
              <BookOpen className="h-5 w-5 text-blue-500" />
            </div>
            <div>
              <p className="text-[20px] font-bold stat-value">{list.length}</p>
              <p className="text-[11px] text-muted-foreground">Total</p>
            </div>
          </CardContent>
        </Card>
        <Card className="card-interactive">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
              <Clock className="h-5 w-5 text-amber-500" />
            </div>
            <div>
              <p className="text-[20px] font-bold stat-value">
                {upcomingCount}
              </p>
              <p className="text-[11px] text-muted-foreground">Due this week</p>
            </div>
          </CardContent>
        </Card>
        <Card className="card-interactive">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10">
              <AlertTriangle className="h-5 w-5 text-red-500" />
            </div>
            <div>
              <p className="text-[20px] font-bold stat-value">{overdueCount}</p>
              <p className="text-[11px] text-muted-foreground">Overdue</p>
            </div>
          </CardContent>
        </Card>
        <Card className="card-interactive">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            </div>
            <div>
              <p className="text-[20px] font-bold stat-value">
                {
                  list.filter((a) =>
                    ["completed", "submitted", "graded"].includes(a.status),
                  ).length
                }
              </p>
              <p className="text-[11px] text-muted-foreground">Completed</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <Select
          value={semester}
          onValueChange={(v) => setSemester(v === "all" ? "" : v)}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Semester" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Semesters</SelectItem>
            {semesters.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v === "all" ? "" : v)}
        >
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {Object.entries(statusLabels).map(([k, v]) => (
              <SelectItem key={k} value={k}>
                {v}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={priorityFilter}
          onValueChange={(v) => setPriorityFilter(v === "all" ? "" : v)}
        >
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            {Object.entries(priorityLabels).map(([k, v]) => (
              <SelectItem key={k} value={k}>
                {v}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {(semester || statusFilter || priorityFilter) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSemester("");
              setStatusFilter("");
              setPriorityFilter("");
            }}
          >
            Clear
          </Button>
        )}
      </div>

      {/* Assignments grouped by module */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <Card className="py-16 text-center animate-fade-in">
          <CardContent>
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 mx-auto mb-4">
              <BookOpen className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-[16px] font-semibold">No assignments found</h3>
            <p className="text-[13px] text-muted-foreground mt-1 mb-5">
              Create your first assignment or adjust filters
            </p>
            <Button onClick={() => setShowCreate(true)} className="gap-1.5">
              <Plus className="h-4 w-4" /> Create Assignment
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([module, moduleAssignments]) => (
            <div key={module}>
              <h2 className="text-[15px] font-semibold mb-3 flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                {module}
              </h2>
              <div className="space-y-2">
                {moduleAssignments.map((assignment) => {
                  const isOverdue =
                    assignment.due_date &&
                    daysUntil(assignment.due_date) < 0 &&
                    !["completed", "submitted", "graded"].includes(
                      assignment.status,
                    );
                  return (
                    <Card
                      key={assignment.id}
                      className={`card-interactive ${isOverdue ? "border-red-300 dark:border-red-800" : ""}`}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-[14px] font-medium">
                                {assignment.title}
                              </h3>
                              <span
                                className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[assignment.status]}`}
                              >
                                {statusLabels[assignment.status]}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-xs font-medium ${priorityColors[assignment.priority]}`}
                              >
                                {assignment.priority}
                              </span>
                              {isOverdue && (
                                <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-900 dark:text-red-300">
                                  Overdue
                                </span>
                              )}
                            </div>
                            {assignment.description && (
                              <p className="text-[12px] text-muted-foreground line-clamp-1 mt-1">
                                {assignment.description}
                              </p>
                            )}
                            <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                              <span>Semester: {assignment.semester}</span>
                              {assignment.weight > 0 && (
                                <span>Weight: {assignment.weight}%</span>
                              )}
                              {assignment.marks !== null && (
                                <span>Marks: {assignment.marks}%</span>
                              )}
                              {assignment.due_date && (
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  {formatDate(assignment.due_date)}
                                  {daysUntil(assignment.due_date) > 0 &&
                                    ` (${daysUntil(assignment.due_date)}d)`}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <Dialog
                              open={editingAssignment?.id === assignment.id}
                              onOpenChange={(open) => {
                                if (!open) setEditingAssignment(null);
                              }}
                            >
                              <DialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() =>
                                    setEditingAssignment(assignment)
                                  }
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-lg">
                                <DialogHeader>
                                  <DialogTitle>Edit Assignment</DialogTitle>
                                </DialogHeader>
                                <AssignmentForm
                                  defaultValues={assignment}
                                  semesters={semesters}
                                  onSubmit={(data) => {
                                    updateAssignment.mutate(
                                      { id: assignment.id, ...data },
                                      {
                                        onSuccess: () =>
                                          setEditingAssignment(null),
                                      },
                                    );
                                  }}
                                  isLoading={updateAssignment.isPending}
                                />
                              </DialogContent>
                            </Dialog>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => {
                                if (confirm("Delete this assignment?"))
                                  deleteAssignment.mutate(assignment.id);
                              }}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit dialog outside is handled by editingAssignment state above */}
    </div>
  );
}

// ── Assignment Form ──
function AssignmentForm({
  defaultValues,
  semesters,
  onSubmit,
  isLoading,
}: {
  defaultValues?: Partial<Assignment>;
  semesters: string[];
  onSubmit: (data: Record<string, unknown>) => void;
  isLoading: boolean;
}) {
  const [semester, setSemester] = useState(defaultValues?.semester || "");
  const [customSemester, setCustomSemester] = useState("");
  const [module, setModule] = useState(defaultValues?.module || "");
  const [title, setTitle] = useState(defaultValues?.title || "");
  const [description, setDescription] = useState(
    defaultValues?.description || "",
  );
  const [startDate, setStartDate] = useState(defaultValues?.start_date || "");
  const [dueDate, setDueDate] = useState(defaultValues?.due_date || "");
  const [status, setStatus] = useState<string>(
    defaultValues?.status || "not_started",
  );
  const [priority, setPriority] = useState<string>(
    defaultValues?.priority || "medium",
  );
  const [weight, setWeight] = useState(defaultValues?.weight ?? 0);
  const [marks, setMarks] = useState<number | "">(defaultValues?.marks ?? "");

  const effectiveSemester = semester === "__custom" ? customSemester : semester;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          semester: effectiveSemester,
          module,
          title,
          description,
          start_date: startDate || null,
          due_date: dueDate || null,
          status,
          priority,
          weight,
          marks: marks === "" ? null : marks,
        });
      }}
      className="space-y-4"
    >
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Semester</Label>
          <Select value={semester} onValueChange={setSemester}>
            <SelectTrigger>
              <SelectValue placeholder="Select semester" />
            </SelectTrigger>
            <SelectContent>
              {semesters.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
              <SelectItem value="__custom">New semester...</SelectItem>
            </SelectContent>
          </Select>
          {semester === "__custom" && (
            <Input
              className="mt-2"
              placeholder="e.g. Y4S1"
              value={customSemester}
              onChange={(e) => setCustomSemester(e.target.value)}
              required
            />
          )}
        </div>
        <div>
          <Label htmlFor="module">Module</Label>
          <Input
            id="module"
            value={module}
            onChange={(e) => setModule(e.target.value)}
            placeholder="e.g. Software Engineering"
            required
          />
        </div>
      </div>
      <div>
        <Label htmlFor="aTitle">Title</Label>
        <Input
          id="aTitle"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div>
        <Label htmlFor="aDesc">Description</Label>
        <Textarea
          id="aDesc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="aStart">Start Date</Label>
          <Input
            id="aStart"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="aDue">Due Date</Label>
          <Input
            id="aDue"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Status</Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(statusLabels).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Priority</Label>
          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(priorityLabels).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="aWeight">Weight (%)</Label>
          <Input
            id="aWeight"
            type="number"
            min={0}
            max={100}
            value={weight}
            onChange={(e) => setWeight(Number(e.target.value))}
          />
        </div>
        <div>
          <Label htmlFor="aMarks">Marks (%)</Label>
          <Input
            id="aMarks"
            type="number"
            min={0}
            max={100}
            value={marks}
            onChange={(e) =>
              setMarks(e.target.value === "" ? "" : Number(e.target.value))
            }
            placeholder="Optional"
          />
        </div>
      </div>
      <Button
        type="submit"
        className="w-full"
        disabled={isLoading || !effectiveSemester || !module || !title}
      >
        {isLoading
          ? "Saving..."
          : defaultValues
            ? "Update Assignment"
            : "Create Assignment"}
      </Button>
    </form>
  );
}
