// Database types
export type TaskStatus = 'todo' | 'doing' | 'done'
export type TransactionType = 'income' | 'expense'
export type CategoryType = 'income' | 'expense'
export type AssignmentStatus = 'not_started' | 'in_progress' | 'completed' | 'submitted' | 'graded'
export type AssignmentPriority = 'low' | 'medium' | 'high' | 'urgent'
export type ProjectStatus = 'planning' | 'in_progress' | 'completed' | 'on_hold'
export type MilestoneStatus = 'pending' | 'in_progress' | 'completed' | 'overdue'
export type FrequencyType = 'weekly' | 'monthly' | 'yearly'
export type ConfidenceLevel = 'low' | 'medium' | 'high'

export interface Profile {
  id: string
  display_name: string
  currency: string
  locale: string
  privacy_mode: boolean
  created_at: string
  updated_at: string
}

export interface Project {
  id: string
  user_id: string
  title: string
  description: string
  start_date: string | null
  end_date: string | null
  status: ProjectStatus
  created_at: string
  updated_at: string
}

export interface ProjectMilestone {
  id: string
  project_id: string
  title: string
  due_date: string | null
  weight: number
  status: MilestoneStatus
  notes: string
  created_at: string
  updated_at: string
}

export interface ProjectTask {
  id: string
  project_id: string
  title: string
  status: TaskStatus
  priority: AssignmentPriority
  start_date: string | null
  due_date: string | null
  created_at: string
  updated_at: string
}

export interface Assignment {
  id: string
  user_id: string
  semester: string
  module: string
  title: string
  description: string
  start_date: string | null
  due_date: string | null
  status: AssignmentStatus
  priority: AssignmentPriority
  weight: number
  marks: number | null
  created_at: string
  updated_at: string
}

export interface SkillLog {
  id: string
  user_id: string
  date: string
  skill: string
  minutes: number
  notes: string
  resource_url: string
  created_at: string
}

export interface Category {
  id: string
  user_id: string
  name: string
  type: CategoryType
  color: string | null
  created_at: string
}

export interface Transaction {
  id: string
  user_id: string
  date: string
  type: TransactionType
  amount: number
  category_id: string | null
  note: string
  payment_method: string
  tags: string[]
  attachment_url: string
  created_at: string
  updated_at: string
  category?: Category
}

export interface Budget {
  id: string
  user_id: string
  month: string
  category_id: string
  limit_amount: number
  created_at: string
  updated_at: string
  category?: Category
}

export interface RecurringPayment {
  id: string
  user_id: string
  title: string
  amount: number
  frequency: FrequencyType
  next_due_date: string
  category_id: string | null
  active: boolean
  created_at: string
  updated_at: string
  category?: Category
}

export interface AiInsight {
  id: string
  user_id: string
  period_start: string
  period_end: string
  input_hash: string
  model: string
  response_json: AiCoachResponse
  created_at: string
}

export interface AiCoachResponse {
  summary: string
  key_findings: string[]
  suggestions: AiSuggestion[]
  alerts: AiAlert[]
  explainability: {
    drivers: AiDriver[]
  }
}

export interface AiSuggestion {
  title: string
  why: string
  how: string
  estimated_monthly_savings: number
  confidence: ConfidenceLevel
}

export interface AiAlert {
  type: 'overspend' | 'anomaly' | 'upcoming_bill'
  message: string
}

export interface AiDriver {
  category: string
  amount: number
  transactions_sample: { date: string; amount: number; note: string }[]
}
