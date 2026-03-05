"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useAnalyze } from "@/hooks/use-api";
import {
  formatCurrency,
  getMonthStart,
  getMonthEnd,
  getDateNDaysAgo,
  toISODate,
} from "@/lib/utils";
import type {
  AiCoachResponse,
  AiSuggestion,
  AiAlert,
  AiDriver,
  ConfidenceLevel,
} from "@/lib/types";
import {
  Bot,
  Sparkles,
  AlertTriangle,
  Lightbulb,
  TrendingDown,
  BarChart3,
  Loader2,
  MessageSquare,
  DollarSign,
  ShieldAlert,
  Eye,
} from "lucide-react";

const quickActions = [
  {
    label: "Analyze this month",
    icon: BarChart3,
    getParams: () => ({
      period_start: getMonthStart(),
      period_end: getMonthEnd(),
    }),
  },
  {
    label: "Find spending cuts",
    icon: TrendingDown,
    getParams: () => ({
      period_start: getDateNDaysAgo(30),
      period_end: toISODate(new Date()),
      focus: "Find areas where I can reduce spending",
    }),
  },
  {
    label: "Budget plan",
    icon: DollarSign,
    getParams: () => ({
      period_start: getDateNDaysAgo(60),
      period_end: toISODate(new Date()),
      focus: "Create a budget plan based on my spending patterns",
    }),
  },
  {
    label: "Why higher this week?",
    icon: AlertTriangle,
    getParams: () => ({
      period_start: getDateNDaysAgo(7),
      period_end: toISODate(new Date()),
      focus: "Why are my expenses higher than usual this week?",
    }),
  },
];

const confidenceColors: Record<ConfidenceLevel, string> = {
  low: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  medium:
    "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
  high: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
};

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  response?: AiCoachResponse;
  timestamp: Date;
}

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [customPrompt, setCustomPrompt] = useState("");
  const [showExplainability, setShowExplainability] = useState<number | null>(
    null,
  );
  const analyze = useAnalyze();

  function handleAnalyze(params: Record<string, unknown>, label: string) {
    const userMsg: ChatMessage = {
      role: "user",
      content: label,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);

    analyze.mutate(params, {
      onSuccess: (data) => {
        const response = (data as { response: AiCoachResponse }).response;
        const assistantMsg: ChatMessage = {
          role: "assistant",
          content: response.summary,
          response,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      },
      onError: (err) => {
        const errMsg: ChatMessage = {
          role: "assistant",
          content: `Sorry, I couldn't complete the analysis. ${err.message}`,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, errMsg]);
      },
    });
  }

  function handleCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customPrompt.trim()) return;
    handleAnalyze(
      {
        period_start: getDateNDaysAgo(30),
        period_end: toISODate(new Date()),
        focus: customPrompt.trim(),
      },
      customPrompt.trim(),
    );
    setCustomPrompt("");
  }

  return (
    <div className="page-enter flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="mb-4 animate-fade-in">
        <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight flex items-center gap-2.5">
          <div className="icon-box h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Bot className="h-5 w-5 text-primary" />
          </div>
          AI Finance Coach
        </h1>
        <p className="text-[14px] text-muted-foreground mt-1">
          Get AI-powered insights and suggestions based on your spending
          patterns
        </p>
      </div>

      {/* Chat Area */}
      <ScrollArea className="flex-1 pr-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 animate-fade-in-up">
            <div className="h-20 w-20 rounded-2xl bg-primary/10 flex items-center justify-center mb-5">
              <Sparkles className="h-10 w-10 text-primary" />
            </div>
            <h2 className="text-[18px] font-semibold mb-1.5">
              Start a conversation
            </h2>
            <p className="text-[13px] text-muted-foreground text-center max-w-md mb-8">
              Ask the AI coach to analyze your finances, find savings
              opportunities, or create budget plans.
            </p>

            {/* Quick Actions */}
            <div className="grid gap-3 grid-cols-2 max-w-md stagger-children">
              {quickActions.map((action) => (
                <Button
                  key={action.label}
                  variant="outline"
                  className="h-auto py-3 px-4 justify-start gap-3 hover-lift"
                  onClick={() =>
                    handleAnalyze(action.getParams(), action.label)
                  }
                  disabled={analyze.isPending}
                >
                  <action.icon className="h-4 w-4 shrink-0 text-primary" />
                  <span className="text-[13px] text-left">{action.label}</span>
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6 pb-4">
            {messages.map((msg, idx) => (
              <div key={idx}>
                {msg.role === "user" ? (
                  <div className="flex justify-end">
                    <div className="bg-primary text-primary-foreground rounded-2xl rounded-br-md px-4 py-2 max-w-[70%]">
                      <p className="text-sm">{msg.content}</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 animate-fade-in">
                    {/* Summary */}
                    <div className="flex gap-3">
                      <div className="shrink-0 mt-1">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <Bot className="h-4 w-4 text-primary" />
                        </div>
                      </div>
                      <div className="flex-1 space-y-3">
                        <div className="bg-muted/70 rounded-2xl rounded-bl-md p-4">
                          <p className="text-[13px] leading-relaxed whitespace-pre-line">
                            {msg.content}
                          </p>
                        </div>

                        {msg.response && (
                          <>
                            {/* Key Findings */}
                            {msg.response.key_findings?.length > 0 && (
                              <Card className="card-interactive">
                                <CardHeader className="pb-2">
                                  <CardTitle className="text-[13px] font-semibold flex items-center gap-2">
                                    <div className="h-6 w-6 rounded-lg bg-amber-500/10 flex items-center justify-center">
                                      <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                                    </div>
                                    Key Findings
                                  </CardTitle>
                                </CardHeader>
                                <CardContent>
                                  <ul className="space-y-1.5">
                                    {msg.response.key_findings.map(
                                      (finding, i) => (
                                        <li
                                          key={i}
                                          className="text-[13px] flex items-start gap-2"
                                        >
                                          <span className="text-primary mt-0.5">
                                            •
                                          </span>
                                          <span>{finding}</span>
                                        </li>
                                      ),
                                    )}
                                  </ul>
                                </CardContent>
                              </Card>
                            )}

                            {/* Alerts */}
                            {msg.response.alerts?.length > 0 && (
                              <Card className="card-interactive border-amber-200 dark:border-amber-500/30">
                                <CardHeader className="pb-2">
                                  <CardTitle className="text-[13px] font-semibold flex items-center gap-2">
                                    <div className="h-6 w-6 rounded-lg bg-amber-500/10 flex items-center justify-center">
                                      <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
                                    </div>
                                    Alerts
                                  </CardTitle>
                                </CardHeader>
                                <CardContent>
                                  <div className="space-y-2">
                                    {msg.response.alerts.map((alert, i) => (
                                      <AlertItem key={i} alert={alert} />
                                    ))}
                                  </div>
                                </CardContent>
                              </Card>
                            )}

                            {/* Suggestions */}
                            {msg.response.suggestions?.length > 0 && (
                              <Card className="card-interactive">
                                <CardHeader className="pb-2">
                                  <CardTitle className="text-[13px] font-semibold flex items-center gap-2">
                                    <div className="h-6 w-6 rounded-lg bg-blue-500/10 flex items-center justify-center">
                                      <Sparkles className="h-3.5 w-3.5 text-blue-500" />
                                    </div>
                                    Suggestions
                                  </CardTitle>
                                </CardHeader>
                                <CardContent>
                                  <div className="space-y-3">
                                    {msg.response.suggestions.map(
                                      (suggestion, i) => (
                                        <SuggestionItem
                                          key={i}
                                          suggestion={suggestion}
                                        />
                                      ),
                                    )}
                                  </div>
                                </CardContent>
                              </Card>
                            )}

                            {/* Explainability Toggle */}
                            {msg.response.explainability?.drivers?.length >
                              0 && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="gap-2"
                                onClick={() =>
                                  setShowExplainability(
                                    showExplainability === idx ? null : idx,
                                  )
                                }
                              >
                                <Eye className="h-3 w-3" />
                                {showExplainability === idx
                                  ? "Hide"
                                  : "Show"}{" "}
                                reasoning
                              </Button>
                            )}

                            {showExplainability === idx &&
                              msg.response.explainability?.drivers && (
                                <Card className="bg-muted/30 border-dashed">
                                  <CardHeader className="pb-2">
                                    <CardTitle className="text-[13px] font-semibold">
                                      Spending Drivers
                                    </CardTitle>
                                  </CardHeader>
                                  <CardContent>
                                    <div className="space-y-4">
                                      {msg.response.explainability.drivers.map(
                                        (driver, i) => (
                                          <DriverItem key={i} driver={driver} />
                                        ),
                                      )}
                                    </div>
                                  </CardContent>
                                </Card>
                              )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {/* Loading indicator */}
            {analyze.isPending && (
              <div className="flex gap-3 animate-fade-in">
                <div className="shrink-0 mt-1">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Bot className="h-4 w-4 text-primary" />
                  </div>
                </div>
                <div className="bg-muted/70 rounded-2xl rounded-bl-md p-4 flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  <span className="text-[13px] text-muted-foreground">
                    Analyzing your finances...
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </ScrollArea>

      {/* Input */}
      <div className="border-t pt-4 mt-4">
        {messages.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {quickActions.map((action) => (
              <Button
                key={action.label}
                variant="outline"
                size="sm"
                className="h-7 text-[11px] gap-1.5"
                onClick={() => handleAnalyze(action.getParams(), action.label)}
                disabled={analyze.isPending}
              >
                <action.icon className="h-3 w-3" />
                {action.label}
              </Button>
            ))}
          </div>
        )}
        <form onSubmit={handleCustomSubmit} className="flex items-center gap-3">
          <div className="flex-1 relative">
            <MessageSquare className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              className="w-full rounded-xl border bg-background px-10 py-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 transition-all duration-200"
              placeholder="Ask about your finances..."
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              disabled={analyze.isPending}
            />
          </div>
          <Button
            type="submit"
            className="rounded-xl"
            disabled={analyze.isPending || !customPrompt.trim()}
          >
            {analyze.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Send"
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}

function AlertItem({ alert }: { alert: AiAlert }) {
  const icons = {
    overspend: <TrendingDown className="h-3.5 w-3.5 text-red-500" />,
    anomaly: <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />,
    upcoming_bill: <DollarSign className="h-3.5 w-3.5 text-blue-500" />,
  };

  return (
    <div className="flex items-start gap-2.5 text-[13px] py-0.5">
      <span className="mt-0.5">{icons[alert.type]}</span>
      <span>{alert.message}</span>
    </div>
  );
}

function SuggestionItem({ suggestion }: { suggestion: AiSuggestion }) {
  return (
    <div className="rounded-xl border p-3.5 space-y-2 hover:border-primary/20 transition-colors duration-200">
      <div className="flex items-center justify-between">
        <h4 className="font-medium text-[13px]">{suggestion.title}</h4>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${confidenceColors[suggestion.confidence]}`}
          >
            {suggestion.confidence}
          </span>
          {suggestion.estimated_monthly_savings > 0 && (
            <Badge variant="success" className="text-[10px]">
              Save {formatCurrency(suggestion.estimated_monthly_savings)}/mo
            </Badge>
          )}
        </div>
      </div>
      <p className="text-[12px] text-muted-foreground leading-relaxed">
        <strong className="text-foreground/80">Why:</strong> {suggestion.why}
      </p>
      <p className="text-[12px] text-muted-foreground leading-relaxed">
        <strong className="text-foreground/80">How:</strong> {suggestion.how}
      </p>
    </div>
  );
}

function DriverItem({ driver }: { driver: AiDriver }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="font-medium text-[13px]">{driver.category}</span>
        <span className="text-[13px] font-semibold tabular-nums">
          {formatCurrency(driver.amount)}
        </span>
      </div>
      {driver.transactions_sample?.length > 0 && (
        <div className="ml-4 space-y-0.5">
          {driver.transactions_sample.map((tx, i) => (
            <div
              key={i}
              className="text-[11px] text-muted-foreground flex items-center justify-between py-0.5"
            >
              <span>
                {tx.date} — {tx.note || "No note"}
              </span>
              <span className="tabular-nums">{formatCurrency(tx.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
