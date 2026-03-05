"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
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
  useProfile,
  useUpdateProfile,
  useCategories,
  useCreateCategory,
  useDeleteCategory,
} from "@/hooks/use-api";
import type { Profile, Category, CategoryType } from "@/lib/types";
import {
  User,
  Palette,
  Shield,
  Download,
  Trash2,
  Plus,
  Tag,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { toISODate } from "@/lib/utils";

export default function SettingsPage() {
  return (
    <div className="page-enter space-y-6">
      <div className="animate-fade-in">
        <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight">
          Settings
        </h1>
        <p className="text-[14px] text-muted-foreground mt-0.5">
          Manage your profile, preferences, and data
        </p>
      </div>

      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4 h-10">
          <TabsTrigger value="profile" className="text-[13px]">
            Profile
          </TabsTrigger>
          <TabsTrigger value="categories" className="text-[13px]">
            Categories
          </TabsTrigger>
          <TabsTrigger value="privacy" className="text-[13px]">
            Privacy
          </TabsTrigger>
          <TabsTrigger value="data" className="text-[13px]">
            Data
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <ProfileTab />
        </TabsContent>
        <TabsContent value="categories">
          <CategoriesTab />
        </TabsContent>
        <TabsContent value="privacy">
          <PrivacyTab />
        </TabsContent>
        <TabsContent value="data">
          <DataTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ── Profile Tab ──
function ProfileTab() {
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();
  const p = profile as Profile | undefined;

  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("");
  const [locale, setLocale] = useState("");
  const [initialized, setInitialized] = useState(false);

  if (p && !initialized) {
    setName(p.display_name || "");
    setCurrency(p.currency || "LKR");
    setLocale(p.locale || "en-LK");
    setInitialized(true);
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-48" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <Card className="card-interactive">
      <CardHeader>
        <CardTitle className="text-[15px] flex items-center gap-2.5">
          <div className="icon-box h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center">
            <User className="h-4 w-4 text-primary" />
          </div>
          Profile
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateProfile.mutate({ display_name: name, currency, locale });
          }}
          className="space-y-4 max-w-md"
        >
          <div>
            <Label htmlFor="name" className="text-[13px]">
              Display Name
            </Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label className="text-[13px]">Currency</Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="LKR">LKR (Sri Lankan Rupee)</SelectItem>
                <SelectItem value="USD">USD (US Dollar)</SelectItem>
                <SelectItem value="EUR">EUR (Euro)</SelectItem>
                <SelectItem value="GBP">GBP (British Pound)</SelectItem>
                <SelectItem value="INR">INR (Indian Rupee)</SelectItem>
                <SelectItem value="AUD">AUD (Australian Dollar)</SelectItem>
                <SelectItem value="CAD">CAD (Canadian Dollar)</SelectItem>
                <SelectItem value="JPY">JPY (Japanese Yen)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[13px]">Locale</Label>
            <Select value={locale} onValueChange={setLocale}>
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en-LK">English (Sri Lanka)</SelectItem>
                <SelectItem value="en-US">English (US)</SelectItem>
                <SelectItem value="en-GB">English (UK)</SelectItem>
                <SelectItem value="en-AU">English (Australia)</SelectItem>
                <SelectItem value="en-IN">English (India)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" disabled={updateProfile.isPending}>
            {updateProfile.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// ── Categories Tab ──
function CategoriesTab() {
  const { data: categories, isLoading } = useCategories();
  const createCategory = useCreateCategory();
  const deleteCategory = useDeleteCategory();
  const [showAdd, setShowAdd] = useState(false);

  const catList = (categories as Category[]) || [];
  const incomeCats = catList.filter((c) => c.type === "income");
  const expenseCats = catList.filter((c) => c.type === "expense");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-[16px] font-semibold flex items-center gap-2.5">
          <div className="icon-box h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center">
            <Tag className="h-4 w-4 text-primary" />
          </div>
          Categories
        </h2>
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-2 h-3 w-3" /> Add Category
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Category</DialogTitle>
            </DialogHeader>
            <CategoryForm
              onSubmit={(data) =>
                createCategory.mutate(data, {
                  onSuccess: () => setShowAdd(false),
                })
              }
              isLoading={createCategory.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 stagger-children">
          <Card className="card-interactive">
            <CardHeader className="pb-2">
              <CardTitle className="text-[13px] font-semibold text-emerald-600 dark:text-emerald-400">
                Income Categories
              </CardTitle>
            </CardHeader>
            <CardContent>
              {incomeCats.length === 0 ? (
                <p className="text-[13px] text-muted-foreground italic">
                  No income categories
                </p>
              ) : (
                <div className="space-y-2">
                  {incomeCats.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between rounded-xl border p-2.5 hover:bg-muted/50 transition-colors duration-200"
                    >
                      <div className="flex items-center gap-2.5">
                        {cat.color && (
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                        )}
                        <span className="text-[13px] font-medium">
                          {cat.name}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => {
                          if (confirm(`Delete "${cat.name}"?`))
                            deleteCategory.mutate(cat.id);
                        }}
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          <Card className="card-interactive">
            <CardHeader className="pb-2">
              <CardTitle className="text-[13px] font-semibold text-red-600 dark:text-red-400">
                Expense Categories
              </CardTitle>
            </CardHeader>
            <CardContent>
              {expenseCats.length === 0 ? (
                <p className="text-[13px] text-muted-foreground italic">
                  No expense categories
                </p>
              ) : (
                <div className="space-y-2">
                  {expenseCats.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between rounded-xl border p-2.5 hover:bg-muted/50 transition-colors duration-200"
                    >
                      <div className="flex items-center gap-2.5">
                        {cat.color && (
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                        )}
                        <span className="text-[13px] font-medium">
                          {cat.name}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => {
                          if (confirm(`Delete "${cat.name}"?`))
                            deleteCategory.mutate(cat.id);
                        }}
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

// ── Privacy Tab ──
function PrivacyTab() {
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();
  const p = profile as Profile | undefined;

  if (isLoading) return <Skeleton className="h-48" />;

  return (
    <Card className="card-interactive">
      <CardHeader>
        <CardTitle className="text-[15px] flex items-center gap-2.5">
          <div className="icon-box h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center">
            <Shield className="h-4 w-4 text-primary" />
          </div>
          Privacy
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[14px] font-medium">Privacy Mode</p>
            <p className="text-[13px] text-muted-foreground mt-0.5 leading-relaxed">
              When enabled, your financial data will not be sent to the AI
              assistant for analysis. AI insights will only use aggregate,
              anonymized statistics.
            </p>
          </div>
          <Switch
            checked={p?.privacy_mode ?? false}
            onCheckedChange={(checked) =>
              updateProfile.mutate({ privacy_mode: checked })
            }
          />
        </div>
        <Separator />
        <div>
          <p className="text-[14px] font-medium mb-2">Data Usage</p>
          <ul className="text-[13px] text-muted-foreground space-y-1.5 leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span> All data is stored
              in your Supabase database (you own it)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span> AI analysis uses
              OpenAI gpt-4o-mini with no data retention
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span> Transaction notes
              are sent for context when privacy mode is off
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span> Only category-level
              aggregates are sent when privacy mode is on
            </li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Data Tab ──
function DataTab() {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function handleExportAll() {
    try {
      const res = await fetch("/api/finance/csv/export");
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `finance-export-${toISODate(new Date())}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Data exported");
    } catch {
      toast.error("Export failed");
    }
  }

  async function handleDeleteAccount() {
    if (confirmDelete !== "DELETE") return;
    setDeleting(true);
    try {
      const res = await fetch("/api/profile", { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete");
      }
      toast.success("Account deleted");
      router.push("/auth/login");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Export */}
      <Card className="card-interactive">
        <CardHeader>
          <CardTitle className="text-[15px] flex items-center gap-2.5">
            <div className="icon-box h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <Download className="h-4 w-4 text-primary" />
            </div>
            Export Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-[13px] text-muted-foreground mb-4">
            Download all your transaction data as a CSV file.
          </p>
          <Button variant="outline" onClick={handleExportAll}>
            <Download className="mr-2 h-4 w-4" /> Export Transactions CSV
          </Button>
        </CardContent>
      </Card>

      {/* Delete Account */}
      <Card className="border-red-200 dark:border-red-500/30">
        <CardHeader>
          <CardTitle className="text-[15px] flex items-center gap-2.5 text-red-600">
            <div className="icon-box h-9 w-9 rounded-xl bg-red-500/10 flex items-center justify-center">
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </div>
            Danger Zone
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-[13px] text-muted-foreground leading-relaxed">
            Permanently delete your account and all associated data. This action
            cannot be undone.
          </p>
          <div className="max-w-sm space-y-3">
            <div>
              <Label htmlFor="confirmDelete" className="text-[13px]">
                Type DELETE to confirm
              </Label>
              <Input
                id="confirmDelete"
                value={confirmDelete}
                onChange={(e) => setConfirmDelete(e.target.value)}
                placeholder="DELETE"
              />
            </div>
            <Button
              variant="destructive"
              disabled={confirmDelete !== "DELETE" || deleting}
              onClick={handleDeleteAccount}
            >
              {deleting ? "Deleting..." : "Delete My Account"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Category Form ──
function CategoryForm({
  onSubmit,
  isLoading,
}: {
  onSubmit: (data: Record<string, unknown>) => void;
  isLoading: boolean;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState<string>("expense");
  const [color, setColor] = useState("#3b82f6");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ name, type, color });
      }}
      className="space-y-4"
    >
      <div>
        <Label htmlFor="catName" className="text-[13px]">
          Name
        </Label>
        <Input
          id="catName"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="mt-1.5"
        />
      </div>
      <div>
        <Label className="text-[13px]">Type</Label>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="income">Income</SelectItem>
            <SelectItem value="expense">Expense</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="catColor">Color</Label>
        <div className="flex items-center gap-3">
          <Input
            id="catColor"
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-10 w-16 p-1"
          />
          <span className="text-sm text-muted-foreground">{color}</span>
        </div>
      </div>
      <Button type="submit" className="w-full" disabled={isLoading || !name}>
        {isLoading ? "Saving..." : "Add Category"}
      </Button>
    </form>
  );
}
