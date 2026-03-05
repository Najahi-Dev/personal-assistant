"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  useProjects,
  useAssignments,
  useSkillLogs,
  useTransactions,
} from "@/hooks/use-api";
import {
  formatCurrency,
  daysUntil,
  getMonthStart,
  getMonthEnd,
  getDateNDaysAgo,
  sum,
} from "@/lib/utils";
import type { Project, Assignment, SkillLog, Transaction } from "@/lib/types";
import {
  FolderKanban,
  BookOpen,
  Zap,
  Wallet,
  TrendingUp,
  TrendingDown,
  Calendar,
  ArrowRight,
  Plus,
  Bot,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  color,
  gradient,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  trend?: number;
  color: string;
  gradient: string;
}) {
  return (
    <Card className="card-interactive group overflow-hidden">
      <CardContent className="p-5 relative">
        {/* Gradient accent bar */}
        <div className={`absolute top-0 left-0 right-0 h-[2px] ${gradient}`} />

        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0 flex-1">
            <p className="text-[13px] font-medium text-muted-foreground">
              {title}
            </p>
            <p className="text-[22px] font-bold leading-tight stat-value tracking-tight">
              {value}
            </p>
            <p className="text-[11px] text-muted-foreground/80">{subtitle}</p>
          </div>
          <div
            className={`icon-box h-11 w-11 shrink-0 ${color} shadow-lg shadow-${color.split("-")[1]}-500/20`}
          >
            <Icon className="h-5 w-5 text-white" />
          </div>
        </div>
        {trend !== undefined && (
          <div
            className={`mt-3 flex items-center gap-1.5 text-[11px] font-medium ${trend >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}
          >
            {trend >= 0 ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingDown className="h-3 w-3" />
            )}
            {Math.abs(trend).toFixed(1)}% vs last period
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function LoadingCards() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <Card key={i}>
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div className="space-y-2 flex-1">
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-7 w-28" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-11 w-11 rounded-xl" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function LoadingSection() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {[1, 2].map((i) => (
        <Card key={i}>
          <CardContent className="p-6">
            <Skeleton className="h-5 w-40 mb-4" />
            <div className="space-y-3">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const now = new Date();
  const monthStart = getMonthStart(now);
  const monthEnd = getMonthEnd(now);
  const weekAgo = getDateNDaysAgo(7);

  const { data: projects, isLoading: loadingProjects } = useProjects();
  const { data: assignments, isLoading: loadingAssignments } = useAssignments();
  const { data: skillLogs, isLoading: loadingSkills } = useSkillLogs({
    from: weekAgo,
  });
  const { data: txResult, isLoading: loadingTx } = useTransactions({
    from: monthStart,
    to: monthEnd,
  });

  const isLoading =
    loadingProjects || loadingAssignments || loadingSkills || loadingTx;

  const projectsList = (projects || []) as Project[];
  const assignmentsList = (assignments || []) as Assignment[];
  const skillsList = (skillLogs || []) as SkillLog[];
  const transactions = (txResult?.data || []) as Transaction[];

  const activeProject =
    projectsList.find((p) => p.status === "in_progress") || projectsList[0];

  const upcomingAssignments = assignmentsList
    .filter(
      (a) =>
        a.due_date &&
        daysUntil(a.due_date) >= 0 &&
        daysUntil(a.due_date) <= 14 &&
        a.status !== "completed" &&
        a.status !== "graded",
    )
    .sort((a, b) => daysUntil(a.due_date!) - daysUntil(b.due_date!));

  const weekMinutes = sum(skillsList.map((s) => s.minutes));

  const skillDates = new Set(skillsList.map((s) => s.date));
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = d.toISOString().split("T")[0];
    if (skillDates.has(ds)) {
      streak++;
    } else if (i > 0) break;
  }

  const income = sum(
    transactions
      .filter((t) => t.type === "income")
      .map((t) => Number(t.amount)),
  );
  const expenses = sum(
    transactions
      .filter((t) => t.type === "expense")
      .map((t) => Number(t.amount)),
  );
  const savings = income - expenses;

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  })();

  if (isLoading)
    return (
      <div className="space-y-8">
        <div>
          <Skeleton className="h-8 w-64 mb-2" />
          <Skeleton className="h-4 w-80" />
        </div>
        <LoadingCards />
        <LoadingSection />
      </div>
    );

  return (
    <div className="space-y-8 page-enter">
      {/* Header */}
      <div className="animate-fade-in">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight">
          {greeting}{" "}
          <span className="animate-fade-in-down inline-block">&#128075;</span>
        </h1>
        <p className="text-[15px] text-muted-foreground mt-1">
          Here&apos;s what&apos;s happening across your projects, studies, and
          finances.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 stagger-children">
        <StatCard
          title="Active Project"
          value={
            activeProject ? activeProject.title.slice(0, 18) : "No project"
          }
          subtitle={
            activeProject
              ? activeProject.status.replace("_", " ")
              : "Create one to get started"
          }
          icon={FolderKanban}
          color="bg-blue-500"
          gradient="bg-gradient-to-r from-blue-500 to-blue-400"
        />
        <StatCard
          title="Upcoming Due"
          value={String(upcomingAssignments.length)}
          subtitle="Assignments in 14 days"
          icon={BookOpen}
          color="bg-amber-500"
          gradient="bg-gradient-to-r from-amber-500 to-orange-400"
        />
        <StatCard
          title="Learning Streak"
          value={`${streak} day${streak !== 1 ? "s" : ""}`}
          subtitle={`${weekMinutes} min this week`}
          icon={Zap}
          color="bg-violet-500"
          gradient="bg-gradient-to-r from-violet-500 to-purple-400"
        />
        <StatCard
          title="Monthly Balance"
          value={formatCurrency(savings)}
          subtitle={`Income: ${formatCurrency(income)}`}
          icon={Wallet}
          color={savings >= 0 ? "bg-emerald-500" : "bg-red-500"}
          gradient={
            savings >= 0
              ? "bg-gradient-to-r from-emerald-500 to-green-400"
              : "bg-gradient-to-r from-red-500 to-rose-400"
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2 stagger-children">
        {/* Upcoming Assignments */}
        <Card className="card-interactive">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10">
                <BookOpen className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              </div>
              <CardTitle className="text-[15px] font-semibold">
                Upcoming Assignments
              </CardTitle>
            </div>
            <Link href="/assignments">
              <Button
                variant="ghost"
                size="sm"
                className="text-[13px] text-muted-foreground hover:text-foreground gap-1"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {upcomingAssignments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-3">
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                </div>
                <p className="text-[14px] font-medium text-foreground">
                  All caught up!
                </p>
                <p className="text-[12px] text-muted-foreground mt-0.5">
                  No upcoming assignments. Enjoy your free time.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {upcomingAssignments.slice(0, 5).map((a, idx) => {
                  const days = daysUntil(a.due_date!);
                  return (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50"
                      style={{ animationDelay: `${idx * 50}ms` }}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium truncate">
                          {a.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {a.module}
                        </p>
                      </div>
                      <Badge
                        variant={
                          days <= 3
                            ? "destructive"
                            : days <= 7
                              ? "warning"
                              : "secondary"
                        }
                        className="text-[11px] ml-2 shrink-0"
                      >
                        {days === 0
                          ? "Today"
                          : days === 1
                            ? "Tomorrow"
                            : `${days}d left`}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Finance Summary */}
        <Card className="card-interactive">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10">
                <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <CardTitle className="text-[15px] font-semibold">
                Monthly Finance
              </CardTitle>
            </div>
            <Link href="/finance">
              <Button
                variant="ghost"
                size="sm"
                className="text-[13px] text-muted-foreground hover:text-foreground gap-1"
              >
                Details <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center rounded-lg bg-emerald-50 dark:bg-emerald-500/10 py-3 px-2">
                <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                  Income
                </p>
                <p className="text-[16px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 stat-value">
                  {formatCurrency(income)}
                </p>
              </div>
              <div className="text-center rounded-lg bg-red-50 dark:bg-red-500/10 py-3 px-2">
                <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                  Expenses
                </p>
                <p className="text-[16px] font-bold text-red-600 dark:text-red-400 mt-0.5 stat-value">
                  {formatCurrency(expenses)}
                </p>
              </div>
              <div className="text-center rounded-lg bg-blue-50 dark:bg-blue-500/10 py-3 px-2">
                <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                  Saved
                </p>
                <p
                  className={`text-[16px] font-bold mt-0.5 stat-value ${savings >= 0 ? "text-blue-600 dark:text-blue-400" : "text-red-600 dark:text-red-400"}`}
                >
                  {formatCurrency(savings)}
                </p>
              </div>
            </div>
            {income > 0 && (
              <div>
                <div className="flex justify-between text-[12px] mb-1.5">
                  <span className="text-muted-foreground">Savings rate</span>
                  <span className="font-semibold">
                    {((savings / income) * 100).toFixed(1)}%
                  </span>
                </div>
                <Progress
                  value={Math.max(0, Math.min(100, (savings / income) * 100))}
                  className="h-2"
                />
              </div>
            )}

            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Top Expense Categories
              </p>
              {(() => {
                const catTotals: Record<string, number> = {};
                transactions
                  .filter((t) => t.type === "expense")
                  .forEach((t) => {
                    const cat =
                      (t.category as { name: string } | undefined)?.name ||
                      "Other";
                    catTotals[cat] = (catTotals[cat] || 0) + Number(t.amount);
                  });
                const sorted = Object.entries(catTotals)
                  .sort(([, a], [, b]) => b - a)
                  .slice(0, 4);
                if (sorted.length === 0)
                  return (
                    <p className="text-[12px] text-muted-foreground">
                      No expenses yet
                    </p>
                  );
                return sorted.map(([cat, total]) => (
                  <div
                    key={cat}
                    className="flex items-center justify-between text-[13px]"
                  >
                    <span className="text-muted-foreground">{cat}</span>
                    <span className="font-semibold tabular-nums">
                      {formatCurrency(total)}
                    </span>
                  </div>
                ));
              })()}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card className="animate-fade-in-up">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <CardTitle className="text-[15px] font-semibold">
              Quick Actions
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/finance?action=add">
              <Button size="sm" className="gap-1.5 text-[13px]">
                <Plus className="h-3.5 w-3.5" /> Transaction
              </Button>
            </Link>
            <Link href="/skills?action=add">
              <Button
                size="sm"
                variant="secondary"
                className="gap-1.5 text-[13px]"
              >
                <Plus className="h-3.5 w-3.5" /> Skill Log
              </Button>
            </Link>
            <Link href="/assignments?action=add">
              <Button
                size="sm"
                variant="secondary"
                className="gap-1.5 text-[13px]"
              >
                <Plus className="h-3.5 w-3.5" /> Assignment
              </Button>
            </Link>
            <Link href="/assistant">
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 text-[13px]"
              >
                <Bot className="h-3.5 w-3.5" /> AI Coach
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
