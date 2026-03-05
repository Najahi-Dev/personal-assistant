"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

async function fetchApi<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || "Request failed")
  return data
}

// Profile
export function useProfile() {
  return useQuery({ queryKey: ["profile"], queryFn: () => fetchApi("/api/profile") })
}

export function useUpdateProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => fetchApi("/api/profile", { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["profile"] }); toast.success("Profile updated") },
    onError: (e: Error) => toast.error(e.message),
  })
}

// Categories
export function useCategories() {
  return useQuery({ queryKey: ["categories"], queryFn: () => fetchApi<unknown[]>("/api/categories") })
}

export function useCreateCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => fetchApi("/api/categories", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["categories"] }); toast.success("Category created") },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => fetchApi(`/api/categories/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["categories"] }); toast.success("Category deleted") },
    onError: (e: Error) => toast.error(e.message),
  })
}

// Projects
export function useProjects() {
  return useQuery({ queryKey: ["projects"], queryFn: () => fetchApi<unknown[]>("/api/projects") })
}

export function useProject(id: string) {
  return useQuery({ queryKey: ["projects", id], queryFn: () => fetchApi(`/api/projects/${id}`), enabled: !!id })
}

export function useCreateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => fetchApi("/api/projects", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["projects"] }); toast.success("Project created") },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: Record<string, unknown>) => fetchApi(`/api/projects/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["projects"] }); toast.success("Project updated") },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => fetchApi(`/api/projects/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["projects"] }); toast.success("Project deleted") },
    onError: (e: Error) => toast.error(e.message),
  })
}

// Milestones
export function useMilestones(projectId: string) {
  return useQuery({
    queryKey: ["milestones", projectId],
    queryFn: () => fetchApi<unknown[]>(`/api/projects/${projectId}/milestones`),
    enabled: !!projectId,
  })
}

export function useCreateMilestone(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => fetchApi(`/api/projects/${projectId}/milestones`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["milestones", projectId] }); toast.success("Milestone created") },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateMilestone() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: Record<string, unknown>) => fetchApi(`/api/milestones/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["milestones"] }); toast.success("Milestone updated") },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteMilestone() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => fetchApi(`/api/milestones/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["milestones"] }); toast.success("Milestone deleted") },
    onError: (e: Error) => toast.error(e.message),
  })
}

// Tasks
export function useTasks(projectId: string) {
  return useQuery({
    queryKey: ["tasks", projectId],
    queryFn: () => fetchApi<unknown[]>(`/api/projects/${projectId}/tasks`),
    enabled: !!projectId,
  })
}

export function useCreateTask(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => fetchApi(`/api/projects/${projectId}/tasks`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["tasks", projectId] }); toast.success("Task created") },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: Record<string, unknown>) => fetchApi(`/api/tasks/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["tasks"] }); toast.success("Task updated") },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => fetchApi(`/api/tasks/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["tasks"] }); toast.success("Task deleted") },
    onError: (e: Error) => toast.error(e.message),
  })
}

// Assignments
export function useAssignments(params?: Record<string, string>) {
  const query = params ? "?" + new URLSearchParams(params).toString() : ""
  return useQuery({ queryKey: ["assignments", params], queryFn: () => fetchApi<unknown[]>(`/api/assignments${query}`) })
}

export function useCreateAssignment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => fetchApi("/api/assignments", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["assignments"] }); toast.success("Assignment created") },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateAssignment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: Record<string, unknown>) => fetchApi(`/api/assignments/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["assignments"] }); toast.success("Assignment updated") },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteAssignment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => fetchApi(`/api/assignments/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["assignments"] }); toast.success("Assignment deleted") },
    onError: (e: Error) => toast.error(e.message),
  })
}

// Skills
export function useSkillLogs(params?: Record<string, string>) {
  const query = params ? "?" + new URLSearchParams(params).toString() : ""
  return useQuery({ queryKey: ["skills", params], queryFn: () => fetchApi<unknown[]>(`/api/skills${query}`) })
}

export function useCreateSkillLog() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => fetchApi("/api/skills", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["skills"] }); toast.success("Skill log added") },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateSkillLog() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: Record<string, unknown>) => fetchApi(`/api/skills/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["skills"] }); toast.success("Skill log updated") },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteSkillLog() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => fetchApi(`/api/skills/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["skills"] }); toast.success("Skill log deleted") },
    onError: (e: Error) => toast.error(e.message),
  })
}

// Transactions
export function useTransactions(params?: Record<string, string>) {
  const query = params ? "?" + new URLSearchParams(params).toString() : ""
  return useQuery({
    queryKey: ["transactions", params],
    queryFn: () => fetchApi<{ data: unknown[]; count: number }>(`/api/finance/transactions${query}`),
  })
}

export function useCreateTransaction() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => fetchApi("/api/finance/transactions", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["transactions"] }); toast.success("Transaction added") },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateTransaction() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: Record<string, unknown>) => fetchApi(`/api/finance/transactions/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["transactions"] }); toast.success("Transaction updated") },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteTransaction() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => fetchApi(`/api/finance/transactions/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["transactions"] }); toast.success("Transaction deleted") },
    onError: (e: Error) => toast.error(e.message),
  })
}

// Budgets
export function useBudgets(month?: string) {
  const query = month ? `?month=${month}` : ""
  return useQuery({ queryKey: ["budgets", month], queryFn: () => fetchApi<unknown[]>(`/api/finance/budgets${query}`) })
}

export function useUpsertBudget() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => fetchApi("/api/finance/budgets", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["budgets"] }); toast.success("Budget saved") },
    onError: (e: Error) => toast.error(e.message),
  })
}

// Recurring
export function useRecurringPayments() {
  return useQuery({ queryKey: ["recurring"], queryFn: () => fetchApi<unknown[]>("/api/finance/recurring") })
}

export function useCreateRecurring() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => fetchApi("/api/finance/recurring", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["recurring"] }); toast.success("Recurring payment created") },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateRecurring() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: Record<string, unknown>) => fetchApi(`/api/finance/recurring/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["recurring"] }); toast.success("Recurring payment updated") },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteRecurring() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => fetchApi(`/api/finance/recurring/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["recurring"] }); toast.success("Recurring payment deleted") },
    onError: (e: Error) => toast.error(e.message),
  })
}

// AI Assistant
export function useAnalyze() {
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => fetchApi("/api/assistant/analyze", { method: "POST", body: JSON.stringify(data) }),
    onError: (e: Error) => toast.error(e.message),
  })
}
