"use client";

import { useState, useMemo, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  useTransactions,
  useCreateTransaction,
  useUpdateTransaction,
  useDeleteTransaction,
  useBudgets,
  useUpsertBudget,
  useRecurringPayments,
  useCreateRecurring,
  useUpdateRecurring,
  useDeleteRecurring,
  useCategories,
} from "@/hooks/use-api";
import {
  formatCurrency,
  formatDate,
  getMonthStart,
  getMonthEnd,
  toISODate,
  sum,
  groupBy,
} from "@/lib/utils";
import type {
  Transaction,
  Budget,
  RecurringPayment,
  Category,
  TransactionType,
  FrequencyType,
} from "@/lib/types";
import {
  Plus,
  Trash2,
  Pencil,
  Wallet,
  TrendingUp,
  TrendingDown,
  Download,
  Upload,
  Search,
  ChevronLeft,
  ChevronRight,
  PiggyBank,
  RefreshCcw,
} from "lucide-react";
import { toast } from "sonner";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";

const COLORS = [
  "#ef4444",
  "#3b82f6",
  "#22c55e",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#f97316",
  "#14b8a6",
  "#6366f1",
];

export default function FinancePage() {
  return (
    <div className="space-y-6 page-enter">
      <div>
        <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight">
          Finance
        </h1>
        <p className="text-[14px] text-muted-foreground mt-0.5">
          Track income, expenses, budgets, and analytics
        </p>
      </div>

      <Tabs defaultValue="transactions" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4 h-10">
          <TabsTrigger value="transactions" className="text-[13px]">
            Transactions
          </TabsTrigger>
          <TabsTrigger value="budgets" className="text-[13px]">
            Budgets
          </TabsTrigger>
          <TabsTrigger value="recurring" className="text-[13px]">
            Recurring
          </TabsTrigger>
          <TabsTrigger value="analytics" className="text-[13px]">
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="transactions">
          <TransactionsTab />
        </TabsContent>
        <TabsContent value="budgets">
          <BudgetsTab />
        </TabsContent>
        <TabsContent value="recurring">
          <RecurringTab />
        </TabsContent>
        <TabsContent value="analytics">
          <AnalyticsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ── Transactions Tab ──
function TransactionsTab() {
  const { data: categories } = useCategories();
  const catList = (categories as Category[]) || [];
  const createTx = useCreateTransaction();
  const updateTx = useUpdateTransaction();
  const deleteTx = useDeleteTransaction();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const params: Record<string, string> = {
    limit: "20",
    offset: String(page * 20),
  };
  if (search) params.search = search;
  if (typeFilter) params.type = typeFilter;
  if (categoryFilter) params.category_id = categoryFilter;

  const { data: result, isLoading } = useTransactions(params);
  const transactions = ((result as { data: Transaction[]; count: number })
    ?.data || []) as Transaction[];
  const totalCount =
    (result as { data: Transaction[]; count: number })?.count || 0;
  const totalPages = Math.ceil(totalCount / 20);

  const monthIncome = useMemo(() => {
    return sum(
      transactions.filter((t) => t.type === "income").map((t) => t.amount),
    );
  }, [transactions]);

  const monthExpenses = useMemo(() => {
    return sum(
      transactions.filter((t) => t.type === "expense").map((t) => t.amount),
    );
  }, [transactions]);

  async function handleCSVExport() {
    try {
      const res = await fetch("/api/finance/csv/export");
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `transactions-${toISODate(new Date())}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("CSV exported");
    } catch {
      toast.error("Export failed");
    }
  }

  async function handleCSVImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("/api/finance/csv/import", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      toast.success(
        `Imported ${data.imported} transactions (${data.skipped} skipped)`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Import failed");
    }
    e.target.value = "";
  }

  return (
    <div className="space-y-4">
      {/* Summary + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-500/10 rounded-lg px-3 py-1.5">
            <TrendingUp className="h-4 w-4 text-emerald-500" />
            <span className="text-[13px] font-semibold text-emerald-700 dark:text-emerald-400">
              {formatCurrency(monthIncome)}
            </span>
          </div>
          <div className="flex items-center gap-2 bg-red-50 dark:bg-red-500/10 rounded-lg px-3 py-1.5">
            <TrendingDown className="h-4 w-4 text-red-500" />
            <span className="text-[13px] font-semibold text-red-700 dark:text-red-400">
              {formatCurrency(monthExpenses)}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleCSVExport}>
            <Download className="mr-2 h-3 w-3" /> Export
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="mr-2 h-3 w-3" /> Import
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleCSVImport}
          />
          <Dialog open={showCreate} onOpenChange={setShowCreate}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="mr-2 h-3 w-3" /> Add
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Transaction</DialogTitle>
              </DialogHeader>
              <TransactionForm
                categories={catList}
                onSubmit={(data) =>
                  createTx.mutate(data, {
                    onSuccess: () => setShowCreate(false),
                  })
                }
                isLoading={createTx.isPending}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search notes..."
            className="pl-9"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        </div>
        <Select
          value={typeFilter}
          onValueChange={(v) => {
            setTypeFilter(v === "all" ? "" : v);
            setPage(0);
          }}
        >
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="income">Income</SelectItem>
            <SelectItem value="expense">Expense</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={categoryFilter}
          onValueChange={(v) => {
            setCategoryFilter(v === "all" ? "" : v);
            setPage(0);
          }}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {catList.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Transactions Table */}
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : transactions.length === 0 ? (
        <Card className="py-12 text-center">
          <CardContent>
            <Wallet className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">No transactions found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Date</th>
                  <th className="px-4 py-3 text-left font-medium">Note</th>
                  <th className="px-4 py-3 text-left font-medium">Category</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="border-b last:border-b-0 hover:bg-muted/30 transition-colors"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      {formatDate(tx.date)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="truncate max-w-[200px]">
                          {tx.note || "-"}
                        </span>
                        {tx.tags?.length > 0 && (
                          <div className="flex gap-1">
                            {tx.tags.slice(0, 2).map((tag) => (
                              <Badge
                                key={tag}
                                variant="secondary"
                                className="text-[10px]"
                              >
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {tx.category?.name || "-"}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-medium whitespace-nowrap ${tx.type === "income" ? "text-green-600" : "text-red-600"}`}
                    >
                      {tx.type === "income" ? "+" : "-"}
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Dialog
                          open={editing?.id === tx.id}
                          onOpenChange={(open) => {
                            if (!open) setEditing(null);
                          }}
                        >
                          <DialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => setEditing(tx)}
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Edit Transaction</DialogTitle>
                            </DialogHeader>
                            <TransactionForm
                              defaultValues={tx}
                              categories={catList}
                              onSubmit={(data) =>
                                updateTx.mutate(
                                  { id: tx.id, ...data },
                                  { onSuccess: () => setEditing(null) },
                                )
                              }
                              isLoading={updateTx.isPending}
                            />
                          </DialogContent>
                        </Dialog>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => {
                            if (confirm("Delete?")) deleteTx.mutate(tx.id);
                          }}
                        >
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {page * 20 + 1}-{Math.min((page + 1) * 20, totalCount)} of{" "}
            {totalCount}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm">
              {page + 1} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages - 1}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Budgets Tab ──
function BudgetsTab() {
  const [month, setMonth] = useState(getMonthStart());
  const { data: budgets, isLoading } = useBudgets(month);
  const { data: categories } = useCategories();
  const { data: txResult } = useTransactions({
    from: month,
    to: getMonthEnd(new Date(month)),
    type: "expense",
    limit: "1000",
  });

  const upsertBudget = useUpsertBudget();
  const [showAdd, setShowAdd] = useState(false);

  const budgetList = (budgets as Budget[]) || [];
  const catList = (categories as Category[]) || [];
  const expenses = ((txResult as { data: Transaction[] })?.data ||
    []) as Transaction[];

  const spentByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((tx) => {
      if (tx.category_id) {
        map[tx.category_id] = (map[tx.category_id] || 0) + tx.amount;
      }
    });
    return map;
  }, [expenses]);

  function changeMonth(delta: number) {
    const d = new Date(month);
    d.setMonth(d.getMonth() + delta);
    setMonth(getMonthStart(d));
  }

  const monthLabel = new Date(month).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={() => changeMonth(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h2 className="text-[16px] font-semibold">{monthLabel}</h2>
          <Button variant="outline" size="icon" onClick={() => changeMonth(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-2 h-3 w-3" /> Set Budget
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Set Budget</DialogTitle>
            </DialogHeader>
            <BudgetForm
              month={month}
              categories={catList.filter((c) => c.type === "expense")}
              onSubmit={(data) =>
                upsertBudget.mutate(data, {
                  onSuccess: () => setShowAdd(false),
                })
              }
              isLoading={upsertBudget.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : budgetList.length === 0 ? (
        <Card className="py-12 text-center">
          <CardContent>
            <PiggyBank className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">
              No budgets set for this month
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {budgetList.map((budget) => {
            const spent = spentByCategory[budget.category_id] || 0;
            const pct = Math.min((spent / budget.limit_amount) * 100, 100);
            const over = spent > budget.limit_amount;
            return (
              <Card key={budget.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">
                      {budget.category?.name || "Unknown"}
                    </span>
                    <span
                      className={`text-sm font-medium ${over ? "text-red-600" : "text-muted-foreground"}`}
                    >
                      {formatCurrency(spent)} /{" "}
                      {formatCurrency(budget.limit_amount)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${over ? "bg-red-500" : pct > 80 ? "bg-yellow-500" : "bg-green-500"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {over && (
                    <p className="text-xs text-red-600 mt-1">
                      Over budget by{" "}
                      {formatCurrency(spent - budget.limit_amount)}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Recurring Tab ──
function RecurringTab() {
  const { data: recurring, isLoading } = useRecurringPayments();
  const { data: categories } = useCategories();
  const createRecurring = useCreateRecurring();
  const updateRecurring = useUpdateRecurring();
  const deleteRecurring = useDeleteRecurring();

  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<RecurringPayment | null>(null);

  const list = (recurring as RecurringPayment[]) || [];
  const catList = (categories as Category[]) || [];

  const totalMonthly = useMemo(() => {
    return sum(
      list
        .filter((r) => r.active)
        .map((r) => {
          if (r.frequency === "weekly") return r.amount * 4.33;
          if (r.frequency === "yearly") return r.amount / 12;
          return r.amount;
        }),
    );
  }, [list]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            Estimated monthly:{" "}
            <span className="font-medium text-foreground">
              {formatCurrency(totalMonthly)}
            </span>
          </p>
        </div>
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-2 h-3 w-3" /> Add Recurring
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Recurring Payment</DialogTitle>
            </DialogHeader>
            <RecurringForm
              categories={catList}
              onSubmit={(data) =>
                createRecurring.mutate(data, {
                  onSuccess: () => setShowAdd(false),
                })
              }
              isLoading={createRecurring.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <Card className="py-12 text-center">
          <CardContent>
            <RefreshCcw className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">No recurring payments</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {list.map((r) => (
            <Card key={r.id} className={!r.active ? "opacity-50" : ""}>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{r.title}</span>
                    <Badge variant="secondary" className="text-xs">
                      {r.frequency}
                    </Badge>
                    {!r.active && (
                      <Badge variant="outline" className="text-xs">
                        Inactive
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {r.category?.name && <span>{r.category.name} · </span>}
                    Next: {formatDate(r.next_due_date)}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-medium text-red-600">
                    {formatCurrency(r.amount)}
                  </span>
                  <Dialog
                    open={editing?.id === r.id}
                    onOpenChange={(open) => {
                      if (!open) setEditing(null);
                    }}
                  >
                    <DialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => setEditing(r)}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Edit Recurring Payment</DialogTitle>
                      </DialogHeader>
                      <RecurringForm
                        defaultValues={r}
                        categories={catList}
                        onSubmit={(data) =>
                          updateRecurring.mutate(
                            { id: r.id, ...data },
                            { onSuccess: () => setEditing(null) },
                          )
                        }
                        isLoading={updateRecurring.isPending}
                      />
                    </DialogContent>
                  </Dialog>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => {
                      if (confirm("Delete?")) deleteRecurring.mutate(r.id);
                    }}
                  >
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Analytics Tab ──
function AnalyticsTab() {
  const [range, setRange] = useState(30);
  const from = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - range);
    return toISODate(d);
  }, [range]);
  const to = toISODate(new Date());

  const { data: txResult } = useTransactions({ from, to, limit: "2000" });
  const txList = ((txResult as { data: Transaction[] })?.data ||
    []) as Transaction[];

  // Daily cashflow
  const dailyCashflow = useMemo(() => {
    const byDate: Record<string, { income: number; expense: number }> = {};
    txList.forEach((tx) => {
      if (!byDate[tx.date]) byDate[tx.date] = { income: 0, expense: 0 };
      byDate[tx.date][tx.type] += tx.amount;
    });
    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, vals]) => ({
        date: new Date(date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        income: vals.income,
        expense: vals.expense,
      }));
  }, [txList]);

  // Category breakdown (expenses only)
  const categoryBreakdown = useMemo(() => {
    const expenses = txList.filter((t) => t.type === "expense");
    const byCategory = groupBy(
      expenses,
      (t) => t.category?.name || "Uncategorized",
    );
    return Object.entries(byCategory)
      .map(([name, txs]) => ({ name, value: sum(txs.map((t) => t.amount)) }))
      .sort((a, b) => b.value - a.value);
  }, [txList]);

  const totalIncome = sum(
    txList.filter((t) => t.type === "income").map((t) => t.amount),
  );
  const totalExpenses = sum(
    txList.filter((t) => t.type === "expense").map((t) => t.amount),
  );
  const savingsRate =
    totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-4 text-sm">
          <span className="text-green-600 font-medium">
            Income: {formatCurrency(totalIncome)}
          </span>
          <span className="text-red-600 font-medium">
            Expenses: {formatCurrency(totalExpenses)}
          </span>
          <span className="font-medium">
            Savings: {savingsRate.toFixed(1)}%
          </span>
        </div>
        <div className="flex gap-1">
          {[7, 30, 90, 180].map((d) => (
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

      <div className="grid gap-4 md:grid-cols-2">
        {/* Cashflow Line Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Cash Flow</CardTitle>
          </CardHeader>
          <CardContent>
            {dailyCashflow.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={dailyCashflow}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <RechartsTooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="income"
                    stroke="#22c55e"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="expense"
                    stroke="#ef4444"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-sm text-muted-foreground py-12">
                No data
              </p>
            )}
          </CardContent>
        </Card>

        {/* Category Pie Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Expenses by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {categoryBreakdown.length > 0 ? (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="50%" height={250}>
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label={false}
                    >
                      {categoryBreakdown.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-1.5 overflow-y-auto max-h-[250px]">
                  {categoryBreakdown.map((c, i) => (
                    <div
                      key={c.name}
                      className="flex items-center gap-2 text-sm"
                    >
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: COLORS[i % COLORS.length] }}
                      />
                      <span className="truncate flex-1">{c.name}</span>
                      <span className="text-muted-foreground text-xs">
                        {formatCurrency(c.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-center text-sm text-muted-foreground py-12">
                No expenses
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ── Transaction Form ──
function TransactionForm({
  defaultValues,
  categories,
  onSubmit,
  isLoading,
}: {
  defaultValues?: Partial<Transaction>;
  categories: Category[];
  onSubmit: (data: Record<string, unknown>) => void;
  isLoading: boolean;
}) {
  const [date, setDate] = useState(
    defaultValues?.date || toISODate(new Date()),
  );
  const [type, setType] = useState<string>(defaultValues?.type || "expense");
  const [amount, setAmount] = useState(defaultValues?.amount ?? 0);
  const [categoryId, setCategoryId] = useState(
    defaultValues?.category_id || "",
  );
  const [note, setNote] = useState(defaultValues?.note || "");
  const [paymentMethod, setPaymentMethod] = useState(
    defaultValues?.payment_method || "",
  );
  const [tags, setTags] = useState(defaultValues?.tags?.join(", ") || "");

  const filteredCats = categories.filter((c) => c.type === type);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          date,
          type,
          amount,
          category_id: categoryId || null,
          note,
          payment_method: paymentMethod,
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        });
      }}
      className="space-y-4"
    >
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="txDate">Date</Label>
          <Input
            id="txDate"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
        <div>
          <Label>Type</Label>
          <Select
            value={type}
            onValueChange={(v) => {
              setType(v);
              setCategoryId("");
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="income">Income</SelectItem>
              <SelectItem value="expense">Expense</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="txAmount">Amount</Label>
          <Input
            id="txAmount"
            type="number"
            step="0.01"
            min="0.01"
            value={amount || ""}
            onChange={(e) => setAmount(Number(e.target.value))}
            required
          />
        </div>
        <div>
          <Label>Category</Label>
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger>
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              {filteredCats.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <Label htmlFor="txNote">Note</Label>
        <Input
          id="txNote"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Description"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="txMethod">Payment Method</Label>
          <Input
            id="txMethod"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            placeholder="Cash, Card, etc."
          />
        </div>
        <div>
          <Label htmlFor="txTags">Tags</Label>
          <Input
            id="txTags"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="tag1, tag2"
          />
        </div>
      </div>
      <Button type="submit" className="w-full" disabled={isLoading || !amount}>
        {isLoading ? "Saving..." : defaultValues ? "Update" : "Add Transaction"}
      </Button>
    </form>
  );
}

// ── Budget Form ──
function BudgetForm({
  month,
  categories,
  onSubmit,
  isLoading,
}: {
  month: string;
  categories: Category[];
  onSubmit: (data: Record<string, unknown>) => void;
  isLoading: boolean;
}) {
  const [categoryId, setCategoryId] = useState("");
  const [limitAmount, setLimitAmount] = useState(0);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ month, category_id: categoryId, limit_amount: limitAmount });
      }}
      className="space-y-4"
    >
      <div>
        <Label>Category</Label>
        <Select value={categoryId} onValueChange={setCategoryId}>
          <SelectTrigger>
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="bLimit">Budget Limit</Label>
        <Input
          id="bLimit"
          type="number"
          step="0.01"
          min="0.01"
          value={limitAmount || ""}
          onChange={(e) => setLimitAmount(Number(e.target.value))}
          required
        />
      </div>
      <Button
        type="submit"
        className="w-full"
        disabled={isLoading || !categoryId || !limitAmount}
      >
        {isLoading ? "Saving..." : "Set Budget"}
      </Button>
    </form>
  );
}

// ── Recurring Form ──
function RecurringForm({
  defaultValues,
  categories,
  onSubmit,
  isLoading,
}: {
  defaultValues?: Partial<RecurringPayment>;
  categories: Category[];
  onSubmit: (data: Record<string, unknown>) => void;
  isLoading: boolean;
}) {
  const [title, setTitle] = useState(defaultValues?.title || "");
  const [amount, setAmount] = useState(defaultValues?.amount ?? 0);
  const [frequency, setFrequency] = useState<string>(
    defaultValues?.frequency || "monthly",
  );
  const [nextDueDate, setNextDueDate] = useState(
    defaultValues?.next_due_date || toISODate(new Date()),
  );
  const [categoryId, setCategoryId] = useState(
    defaultValues?.category_id || "",
  );
  const [active, setActive] = useState(defaultValues?.active ?? true);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          title,
          amount,
          frequency,
          next_due_date: nextDueDate,
          category_id: categoryId || null,
          active,
        });
      }}
      className="space-y-4"
    >
      <div>
        <Label htmlFor="rTitle">Title</Label>
        <Input
          id="rTitle"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="rAmount">Amount</Label>
          <Input
            id="rAmount"
            type="number"
            step="0.01"
            min="0.01"
            value={amount || ""}
            onChange={(e) => setAmount(Number(e.target.value))}
            required
          />
        </div>
        <div>
          <Label>Frequency</Label>
          <Select value={frequency} onValueChange={setFrequency}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="yearly">Yearly</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="rNext">Next Due Date</Label>
          <Input
            id="rNext"
            type="date"
            value={nextDueDate}
            onChange={(e) => setNextDueDate(e.target.value)}
            required
          />
        </div>
        <div>
          <Label>Category</Label>
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger>
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              {categories
                .filter((c) => c.type === "expense")
                .map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="rActive"
          checked={active}
          onChange={(e) => setActive(e.target.checked)}
          className="h-4 w-4 rounded border-gray-300"
        />
        <Label htmlFor="rActive">Active</Label>
      </div>
      <Button
        type="submit"
        className="w-full"
        disabled={isLoading || !title || !amount}
      >
        {isLoading ? "Saving..." : defaultValues ? "Update" : "Add Recurring"}
      </Button>
    </form>
  );
}
