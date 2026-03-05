"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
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
  useProjects,
  useProject,
  useCreateProject,
  useUpdateProject,
  useDeleteProject,
  useMilestones,
  useCreateMilestone,
  useUpdateMilestone,
  useDeleteMilestone,
  useTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
} from "@/hooks/use-api";
import { formatDate, daysUntil } from "@/lib/utils";
import type {
  Project,
  ProjectMilestone,
  ProjectTask,
  ProjectStatus,
  MilestoneStatus,
  TaskStatus,
  AssignmentPriority,
} from "@/lib/types";
import {
  Plus,
  ChevronLeft,
  GripVertical,
  Calendar,
  Target,
  CheckCircle2,
  Clock,
  Trash2,
  Pencil,
  MoreHorizontal,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const statusColors: Record<ProjectStatus, string> = {
  planning: "bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300",
  in_progress:
    "bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300",
  completed:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300",
  on_hold: "bg-gray-100 text-gray-600 dark:bg-gray-800/60 dark:text-gray-400",
};

const milestoneStatusColors: Record<MilestoneStatus, string> = {
  pending: "bg-gray-100 text-gray-600 dark:bg-gray-800/60 dark:text-gray-400",
  in_progress:
    "bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300",
  completed:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300",
  overdue: "bg-red-100 text-red-600 dark:bg-red-900/60 dark:text-red-300",
};

const taskColumnLabels: Record<TaskStatus, string> = {
  todo: "To Do",
  doing: "In Progress",
  done: "Done",
};

const taskColumnIcons: Record<TaskStatus, string> = {
  todo: "bg-gray-400",
  doing: "bg-blue-500",
  done: "bg-emerald-500",
};

const priorityColors: Record<AssignmentPriority, string> = {
  low: "bg-gray-100 text-gray-600 dark:bg-gray-800/60 dark:text-gray-400",
  medium: "bg-blue-100 text-blue-600 dark:bg-blue-900/60 dark:text-blue-400",
  high: "bg-amber-100 text-amber-600 dark:bg-amber-900/60 dark:text-amber-400",
  urgent: "bg-red-100 text-red-600 dark:bg-red-900/60 dark:text-red-400",
};

export default function ProjectPage() {
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null,
  );

  if (selectedProjectId) {
    return (
      <ProjectDetail
        projectId={selectedProjectId}
        onBack={() => setSelectedProjectId(null)}
      />
    );
  }

  return <ProjectList onSelect={setSelectedProjectId} />;
}

// ── Project List ──
function ProjectList({ onSelect }: { onSelect: (id: string) => void }) {
  const { data: projects, isLoading } = useProjects();
  const createProject = useCreateProject();
  const deleteProject = useDeleteProject();
  const [showCreate, setShowCreate] = useState(false);

  return (
    <div className="space-y-6 page-enter">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight">
            Projects
          </h1>
          <p className="text-[14px] text-muted-foreground mt-0.5">
            Track your final year project and milestones
          </p>
        </div>
        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> New Project
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Project</DialogTitle>
            </DialogHeader>
            <ProjectForm
              onSubmit={(data) => {
                createProject.mutate(data, {
                  onSuccess: () => setShowCreate(false),
                });
              }}
              isLoading={createProject.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-5">
                <Skeleton className="h-5 w-3/4 mb-3" />
                <Skeleton className="h-3 w-16 rounded-full mb-3" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (projects as Project[])?.length === 0 ? (
        <Card className="py-16 text-center animate-fade-in">
          <CardContent>
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 mx-auto mb-4">
              <Target className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-[16px] font-semibold">No projects yet</h3>
            <p className="text-[13px] text-muted-foreground mt-1 mb-5">
              Create your first project to get started
            </p>
            <Button onClick={() => setShowCreate(true)} className="gap-1.5">
              <Plus className="h-4 w-4" /> Create Project
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 stagger-children">
          {(projects as Project[])?.map((project) => (
            <Card
              key={project.id}
              className="cursor-pointer card-interactive group"
              onClick={() => onSelect(project.id)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-[15px] line-clamp-1 group-hover:text-primary transition-colors">
                    {project.title}
                  </CardTitle>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      asChild
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm("Delete this project?"))
                            deleteProject.mutate(project.id);
                        }}
                      >
                        <Trash2 className="mr-2 h-4 w-4" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <span
                  className={`inline-block w-fit rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[project.status]}`}
                >
                  {project.status.replace("_", " ")}
                </span>
              </CardHeader>
              <CardContent>
                {project.description && (
                  <p className="text-[13px] text-muted-foreground line-clamp-2 mb-3">
                    {project.description}
                  </p>
                )}
                <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
                  {project.start_date && (
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />{" "}
                      {formatDate(project.start_date)}
                    </span>
                  )}
                  {project.end_date && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />{" "}
                      {daysUntil(project.end_date)} days left
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Project Detail ──
function ProjectDetail({
  projectId,
  onBack,
}: {
  projectId: string;
  onBack: () => void;
}) {
  const { data: project, isLoading: loadingProject } = useProject(projectId);
  const { data: milestones, isLoading: loadingMilestones } =
    useMilestones(projectId);
  const { data: tasks, isLoading: loadingTasks } = useTasks(projectId);
  const updateProject = useUpdateProject();
  const createMilestone = useCreateMilestone(projectId);
  const updateMilestone = useUpdateMilestone();
  const deleteMilestone = useDeleteMilestone();
  const createTask = useCreateTask(projectId);
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [showEditProject, setShowEditProject] = useState(false);
  const [showAddMilestone, setShowAddMilestone] = useState(false);
  const [showAddTask, setShowAddTask] = useState(false);
  const [editingMilestone, setEditingMilestone] =
    useState<ProjectMilestone | null>(null);
  const [activeTab, setActiveTab] = useState<"milestones" | "board">("board");

  const p = project as Project | undefined;
  const mList = (milestones as ProjectMilestone[]) || [];
  const tList = (tasks as ProjectTask[]) || [];

  const completedMilestones = mList.filter(
    (m) => m.status === "completed",
  ).length;
  const totalMilestones = mList.length;
  const milestoneProgress =
    totalMilestones > 0 ? (completedMilestones / totalMilestones) * 100 : 0;

  const doneTasks = tList.filter((t) => t.status === "done").length;
  const totalTasks = tList.length;
  const taskProgress = totalTasks > 0 ? (doneTasks / totalTasks) * 100 : 0;

  if (loadingProject) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!p) return null;

  return (
    <div className="space-y-6 page-enter">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="shrink-0"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[22px] sm:text-[26px] font-bold tracking-tight truncate">
              {p.title}
            </h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[p.status]}`}
            >
              {p.status.replace("_", " ")}
            </span>
          </div>
          {p.description && (
            <p className="text-[13px] text-muted-foreground mt-1 line-clamp-2">
              {p.description}
            </p>
          )}
        </div>
        <Dialog open={showEditProject} onOpenChange={setShowEditProject}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Pencil className="mr-2 h-3 w-3" /> Edit
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Project</DialogTitle>
            </DialogHeader>
            <ProjectForm
              defaultValues={p}
              onSubmit={(data) => {
                updateProject.mutate(
                  { id: p.id, ...data },
                  { onSuccess: () => setShowEditProject(false) },
                );
              }}
              isLoading={updateProject.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Progress Cards */}
      <div className="grid gap-4 md:grid-cols-3 stagger-children">
        <Card className="card-interactive">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-medium">Milestones</span>
              <span className="text-[13px] text-muted-foreground tabular-nums">
                {completedMilestones}/{totalMilestones}
              </span>
            </div>
            <Progress value={milestoneProgress} className="h-2" />
          </CardContent>
        </Card>
        <Card className="card-interactive">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-medium">Tasks</span>
              <span className="text-[13px] text-muted-foreground tabular-nums">
                {doneTasks}/{totalTasks}
              </span>
            </div>
            <Progress value={taskProgress} className="h-2" />
          </CardContent>
        </Card>
        <Card className="card-interactive">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-medium">Timeline</span>
            </div>
            <div className="flex gap-4 text-[12px] text-muted-foreground">
              {p.start_date && <span>Start: {formatDate(p.start_date)}</span>}
              {p.end_date && <span>End: {formatDate(p.end_date)}</span>}
              {!p.start_date && !p.end_date && <span>No dates set</span>}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tab Toggle */}
      <div className="flex items-center gap-2">
        <Button
          variant={activeTab === "board" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveTab("board")}
        >
          Task Board
        </Button>
        <Button
          variant={activeTab === "milestones" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveTab("milestones")}
        >
          Milestones
        </Button>
      </div>

      {/* Task Board */}
      {activeTab === "board" && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[16px] font-semibold">Task Board</h2>
            <Dialog open={showAddTask} onOpenChange={setShowAddTask}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="mr-2 h-3 w-3" /> Add Task
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Task</DialogTitle>
                </DialogHeader>
                <TaskForm
                  onSubmit={(data) => {
                    createTask.mutate(data, {
                      onSuccess: () => setShowAddTask(false),
                    });
                  }}
                  isLoading={createTask.isPending}
                />
              </DialogContent>
            </Dialog>
          </div>

          {loadingTasks ? (
            <div className="grid gap-4 md:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-48" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {(["todo", "doing", "done"] as TaskStatus[]).map((status) => {
                const columnTasks = tList.filter((t) => t.status === status);
                return (
                  <div
                    key={status}
                    className="rounded-xl border bg-muted/30 p-3 kanban-column"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div
                          className={`h-2 w-2 rounded-full ${taskColumnIcons[status]}`}
                        />
                        <h3 className="font-medium text-[13px]">
                          {taskColumnLabels[status]}
                        </h3>
                      </div>
                      <Badge
                        variant="secondary"
                        className="text-[11px] h-5 min-w-[20px] justify-center"
                      >
                        {columnTasks.length}
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      {columnTasks.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          onStatusChange={(newStatus) =>
                            updateTask.mutate({
                              id: task.id,
                              status: newStatus,
                            })
                          }
                          onDelete={() => {
                            if (confirm("Delete this task?"))
                              deleteTask.mutate(task.id);
                          }}
                        />
                      ))}
                      {columnTasks.length === 0 && (
                        <p className="text-[12px] text-muted-foreground text-center py-6 italic">
                          No tasks yet
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Milestones */}
      {activeTab === "milestones" && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[16px] font-semibold">Milestones</h2>
            <Dialog open={showAddMilestone} onOpenChange={setShowAddMilestone}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="mr-2 h-3 w-3" /> Add Milestone
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Milestone</DialogTitle>
                </DialogHeader>
                <MilestoneForm
                  onSubmit={(data) => {
                    createMilestone.mutate(data, {
                      onSuccess: () => setShowAddMilestone(false),
                    });
                  }}
                  isLoading={createMilestone.isPending}
                />
              </DialogContent>
            </Dialog>
          </div>

          {loadingMilestones ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
          ) : mList.length === 0 ? (
            <Card className="py-8 text-center">
              <CardContent>
                <p className="text-muted-foreground">
                  No milestones yet. Add your first milestone to track progress.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {mList.map((milestone) => (
                <Card key={milestone.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium">{milestone.title}</h3>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${milestoneStatusColors[milestone.status]}`}
                          >
                            {milestone.status.replace("_", " ")}
                          </span>
                        </div>
                        {milestone.notes && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {milestone.notes}
                          </p>
                        )}
                        <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
                          {milestone.due_date && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Due: {formatDate(milestone.due_date)}
                              {daysUntil(milestone.due_date) > 0 &&
                                ` (${daysUntil(milestone.due_date)} days)`}
                            </span>
                          )}
                          <span>Weight: {milestone.weight}%</span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        {milestone.status !== "completed" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() =>
                              updateMilestone.mutate({
                                id: milestone.id,
                                status: "completed",
                              })
                            }
                          >
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                          </Button>
                        )}
                        <Dialog
                          open={editingMilestone?.id === milestone.id}
                          onOpenChange={(open) => {
                            if (!open) setEditingMilestone(null);
                          }}
                        >
                          <DialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => setEditingMilestone(milestone)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Edit Milestone</DialogTitle>
                            </DialogHeader>
                            <MilestoneForm
                              defaultValues={milestone}
                              onSubmit={(data) => {
                                updateMilestone.mutate(
                                  { id: milestone.id, ...data },
                                  {
                                    onSuccess: () => setEditingMilestone(null),
                                  },
                                );
                              }}
                              isLoading={updateMilestone.isPending}
                            />
                          </DialogContent>
                        </Dialog>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => {
                            if (confirm("Delete this milestone?"))
                              deleteMilestone.mutate(milestone.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Task Card ──
function TaskCard({
  task,
  onStatusChange,
  onDelete,
}: {
  task: ProjectTask;
  onStatusChange: (status: TaskStatus) => void;
  onDelete: () => void;
}) {
  const nextStatus: Record<TaskStatus, TaskStatus | null> = {
    todo: "doing",
    doing: "done",
    done: null,
  };
  const prevStatus: Record<TaskStatus, TaskStatus | null> = {
    todo: null,
    doing: "todo",
    done: "doing",
  };

  return (
    <Card className="card-interactive group">
      <CardContent className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-medium truncate">{task.title}</p>
            <div className="mt-1.5 flex items-center gap-2">
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${priorityColors[task.priority]}`}
              >
                {task.priority}
              </span>
              {task.due_date && (
                <span className="text-[10px] text-muted-foreground">
                  {formatDate(task.due_date)}
                </span>
              )}
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0">
                <MoreHorizontal className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {prevStatus[task.status] && (
                <DropdownMenuItem
                  onClick={() => onStatusChange(prevStatus[task.status]!)}
                >
                  Move to {taskColumnLabels[prevStatus[task.status]!]}
                </DropdownMenuItem>
              )}
              {nextStatus[task.status] && (
                <DropdownMenuItem
                  onClick={() => onStatusChange(nextStatus[task.status]!)}
                >
                  Move to {taskColumnLabels[nextStatus[task.status]!]}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem className="text-destructive" onClick={onDelete}>
                <Trash2 className="mr-2 h-3 w-3" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Forms ──
function ProjectForm({
  defaultValues,
  onSubmit,
  isLoading,
}: {
  defaultValues?: Partial<Project>;
  onSubmit: (data: Record<string, unknown>) => void;
  isLoading: boolean;
}) {
  const [title, setTitle] = useState(defaultValues?.title || "");
  const [description, setDescription] = useState(
    defaultValues?.description || "",
  );
  const [startDate, setStartDate] = useState(defaultValues?.start_date || "");
  const [endDate, setEndDate] = useState(defaultValues?.end_date || "");
  const [status, setStatus] = useState<string>(
    defaultValues?.status || "planning",
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          title,
          description,
          start_date: startDate || null,
          end_date: endDate || null,
          status,
        });
      }}
      className="space-y-4"
    >
      <div>
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="startDate">Start Date</Label>
          <Input
            id="startDate"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="endDate">End Date</Label>
          <Input
            id="endDate"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
      </div>
      <div>
        <Label>Status</Label>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="planning">Planning</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="on_hold">On Hold</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" className="w-full" disabled={isLoading || !title}>
        {isLoading
          ? "Saving..."
          : defaultValues
            ? "Update Project"
            : "Create Project"}
      </Button>
    </form>
  );
}

function MilestoneForm({
  defaultValues,
  onSubmit,
  isLoading,
}: {
  defaultValues?: Partial<ProjectMilestone>;
  onSubmit: (data: Record<string, unknown>) => void;
  isLoading: boolean;
}) {
  const [title, setTitle] = useState(defaultValues?.title || "");
  const [dueDate, setDueDate] = useState(defaultValues?.due_date || "");
  const [weight, setWeight] = useState(defaultValues?.weight ?? 1);
  const [status, setStatus] = useState<string>(
    defaultValues?.status || "pending",
  );
  const [notes, setNotes] = useState(defaultValues?.notes || "");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ title, due_date: dueDate || null, weight, status, notes });
      }}
      className="space-y-4"
    >
      <div>
        <Label htmlFor="mTitle">Title</Label>
        <Input
          id="mTitle"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="mDueDate">Due Date</Label>
          <Input
            id="mDueDate"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="mWeight">Weight (%)</Label>
          <Input
            id="mWeight"
            type="number"
            min={0}
            max={100}
            value={weight}
            onChange={(e) => setWeight(Number(e.target.value))}
          />
        </div>
      </div>
      <div>
        <Label>Status</Label>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="overdue">Overdue</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="mNotes">Notes</Label>
        <Textarea
          id="mNotes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
        />
      </div>
      <Button type="submit" className="w-full" disabled={isLoading || !title}>
        {isLoading
          ? "Saving..."
          : defaultValues
            ? "Update Milestone"
            : "Add Milestone"}
      </Button>
    </form>
  );
}

function TaskForm({
  defaultValues,
  onSubmit,
  isLoading,
}: {
  defaultValues?: Partial<ProjectTask>;
  onSubmit: (data: Record<string, unknown>) => void;
  isLoading: boolean;
}) {
  const [title, setTitle] = useState(defaultValues?.title || "");
  const [priority, setPriority] = useState<string>(
    defaultValues?.priority || "medium",
  );
  const [dueDate, setDueDate] = useState(defaultValues?.due_date || "");
  const [status, setStatus] = useState<string>(defaultValues?.status || "todo");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ title, priority, due_date: dueDate || null, status });
      }}
      className="space-y-4"
    >
      <div>
        <Label htmlFor="tTitle">Title</Label>
        <Input
          id="tTitle"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Priority</Label>
          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="tDueDate">Due Date</Label>
          <Input
            id="tDueDate"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>
      </div>
      <div>
        <Label>Status</Label>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todo">To Do</SelectItem>
            <SelectItem value="doing">In Progress</SelectItem>
            <SelectItem value="done">Done</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" className="w-full" disabled={isLoading || !title}>
        {isLoading ? "Saving..." : defaultValues ? "Update Task" : "Add Task"}
      </Button>
    </form>
  );
}
