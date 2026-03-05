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
import type {
  Project,
  Assignment,
  SkillLog,
  Transaction,
  ProjectTask,
  ProjectMilestone,
} from "@/lib/types";
import {
  FolderKanban,
  BookOpen,
  Zap,
  Wallet,
  TrendingUp,
  TrendingDown,
  Calendar,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  color,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  trend?: number;
  color: string;
}) {
  return (
    <Card className="transition-all hover:shadow-md">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          </div>
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}
          >
            <Icon className="h-6 w-6 text-white" />
          </div>
        </div>
        {trend !== undefined && (
          <div
            className={`mt-3 flex items-center gap-1 text-xs ${trend >= 0 ? "text-green-600" : "text-red-600"}`}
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
          <CardContent className="p-6">
            <Skeleton className="h-4 w-24 mb-2" />
            <Skeleton className="h-8 w-32 mb-1" />
            <Skeleton className="h-3 w-20" />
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

  // Compute stats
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

  // Calculate streak
  const today = new Date().toISOString().split("T")[0];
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

  if (isLoading)
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Your personal assistant overview
          </p>
        </div>
        <LoadingCards />
      </div>
    );

  return (
    <div className="space-y-6 animate-in fade-in-0 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Your personal assistant overview
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Project"
          value={
            activeProject ? activeProject.title.slice(0, 20) : "No project"
          }
          subtitle={
            activeProject
              ? activeProject.status.replace("_", " ")
              : "Create one"
          }
          icon={FolderKanban}
          color="bg-blue-500"
        />
        <StatCard
          title="Upcoming Assignments"
          value={String(upcomingAssignments.length)}
          subtitle="Due in next 14 days"
          icon={BookOpen}
          color="bg-orange-500"
        />
        <StatCard
          title="Learning Streak"
          value={`${streak} day${streak !== 1 ? "s" : ""}`}
          subtitle={`${weekMinutes} min this week`}
          icon={Zap}
          color="bg-purple-500"
        />
        <StatCard
          title="This Month"
          value={formatCurrency(savings)}
          subtitle={`Income: ${formatCurrency(income)}`}
          icon={Wallet}
          color={savings >= 0 ? "bg-green-500" : "bg-red-500"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming Assignments */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-lg">Upcoming Assignments</CardTitle>
            <Link href="/assignments">
              <Button variant="ghost" size="sm">
                View all <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {upcomingAssignments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                <Calendar className="h-10 w-10 mb-2 opacity-50" />
                <p>No upcoming assignments</p>
                <p className="text-xs">Enjoy your free time!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingAssignments.slice(0, 5).map((a) => {
                  const days = daysUntil(a.due_date!);
                  return (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">
                          {a.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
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
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-lg">Monthly Finance</CardTitle>
            <Link href="/finance">
              <Button variant="ghost" size="sm">
                Details <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Income</p>
                <p className="text-lg font-bold text-green-600">
                  {formatCurrency(income)}
                </p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Expenses</p>
                <p className="text-lg font-bold text-red-600">
                  {formatCurrency(expenses)}
                </p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Savings</p>
                <p
                  className={`text-lg font-bold ${savings >= 0 ? "text-green-600" : "text-red-600"}`}
                >
                  {formatCurrency(savings)}
                </p>
              </div>
            </div>
            {income > 0 && (
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Savings rate</span>
                  <span className="font-medium">
                    {((savings / income) * 100).toFixed(1)}%
                  </span>
                </div>
                <Progress
                  value={Math.max(0, Math.min(100, (savings / income) * 100))}
                />
              </div>
            )}

            {/* Top categories */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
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
                    <p className="text-xs text-muted-foreground">
                      No expenses yet
                    </p>
                  );
                return sorted.map(([cat, total]) => (
                  <div
                    key={cat}
                    className="flex items-center justify-between text-sm"
                  >
                    <span>{cat}</span>
                    <span className="font-medium">{formatCurrency(total)}</span>
                  </div>
                ));
              })()}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Link href="/finance?action=add">
              <Button size="sm">+ Transaction</Button>
            </Link>
            <Link href="/skills?action=add">
              <Button size="sm" variant="secondary">
                + Skill Log
              </Button>
            </Link>
            <Link href="/assignments?action=add">
              <Button size="sm" variant="secondary">
                + Assignment
              </Button>
            </Link>
            <Link href="/assistant">
              <Button size="sm" variant="outline">
                AI Coach
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
