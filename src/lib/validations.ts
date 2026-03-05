import { z } from 'zod/v4'

// Projects
export const projectSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().max(2000).optional().default(''),
  start_date: z.string().nullable().optional(),
  end_date: z.string().nullable().optional(),
  status: z.enum(['planning', 'in_progress', 'completed', 'on_hold']).optional().default('planning'),
})

export const milestoneSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  due_date: z.string().nullable().optional(),
  weight: z.number().int().min(0).max(100).optional().default(1),
  status: z.enum(['pending', 'in_progress', 'completed', 'overdue']).optional().default('pending'),
  notes: z.string().max(2000).optional().default(''),
})

export const taskSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  status: z.enum(['todo', 'doing', 'done']).optional().default('todo'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().default('medium'),
  start_date: z.string().nullable().optional(),
  due_date: z.string().nullable().optional(),
})

// Assignments
export const assignmentSchema = z.object({
  semester: z.string().min(1, 'Semester is required').max(50),
  module: z.string().min(1, 'Module is required').max(200),
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().max(2000).optional().default(''),
  start_date: z.string().nullable().optional(),
  due_date: z.string().nullable().optional(),
  status: z.enum(['not_started', 'in_progress', 'completed', 'submitted', 'graded']).optional().default('not_started'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().default('medium'),
  weight: z.number().min(0).max(100).optional().default(0),
  marks: z.number().min(0).max(100).nullable().optional(),
})

// Skill Logs
export const skillLogSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  skill: z.string().min(1, 'Skill is required').max(100),
  minutes: z.number().int().min(1, 'Minutes must be at least 1').max(1440),
  notes: z.string().max(1000).optional().default(''),
  resource_url: z.string().max(500).optional().default(''),
})

// Categories
export const categorySchema = z.object({
  name: z.string().min(1, 'Name is required').max(50),
  type: z.enum(['income', 'expense']),
  color: z.string().max(20).nullable().optional(),
})

// Transactions
export const transactionSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  type: z.enum(['income', 'expense']),
  amount: z.number().positive('Amount must be positive'),
  category_id: z.string().uuid().nullable().optional(),
  note: z.string().max(500).optional().default(''),
  payment_method: z.string().max(50).optional().default(''),
  tags: z.array(z.string().max(30)).max(10).optional().default([]),
  attachment_url: z.string().max(500).optional().default(''),
})

// Budgets
export const budgetSchema = z.object({
  month: z.string().min(1, 'Month is required'),
  category_id: z.string().uuid('Invalid category'),
  limit_amount: z.number().positive('Limit must be positive'),
})

// Recurring Payments
export const recurringPaymentSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  amount: z.number().positive('Amount must be positive'),
  frequency: z.enum(['weekly', 'monthly', 'yearly']),
  next_due_date: z.string().min(1, 'Next due date is required'),
  category_id: z.string().uuid().nullable().optional(),
  active: z.boolean().optional().default(true),
})

// AI Assistant
export const analyzeSchema = z.object({
  period: z.enum(['week', 'month', '90d']).optional().default('month'),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
  user_question: z.string().min(1).max(500),
  options: z.object({
    privacy_mode: z.boolean().optional().default(false),
    include_transactions: z.boolean().optional().default(true),
    include_budgets: z.boolean().optional().default(true),
  }).optional().default({ privacy_mode: false, include_transactions: true, include_budgets: true }),
})

// Profile
export const profileSchema = z.object({
  display_name: z.string().max(100).optional(),
  currency: z.string().max(10).optional(),
  locale: z.string().max(20).optional(),
  privacy_mode: z.boolean().optional(),
})

export type ProjectInput = z.infer<typeof projectSchema>
export type MilestoneInput = z.infer<typeof milestoneSchema>
export type TaskInput = z.infer<typeof taskSchema>
export type AssignmentInput = z.infer<typeof assignmentSchema>
export type SkillLogInput = z.infer<typeof skillLogSchema>
export type CategoryInput = z.infer<typeof categorySchema>
export type TransactionInput = z.infer<typeof transactionSchema>
export type BudgetInput = z.infer<typeof budgetSchema>
export type RecurringPaymentInput = z.infer<typeof recurringPaymentSchema>
export type AnalyzeInput = z.infer<typeof analyzeSchema>
export type ProfileInput = z.infer<typeof profileSchema>
