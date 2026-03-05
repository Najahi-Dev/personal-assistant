import type { Transaction, Budget, RecurringPayment, Category } from '@/lib/types'
import { sum, groupBy } from '@/lib/utils'

export interface FinanceStats {
  totalIncome: number
  totalExpenses: number
  savings: number
  savingsRate: number
  categoryBreakdown: CategoryStat[]
  budgetVariance: BudgetVariance[]
  anomalies: Anomaly[]
  recurringDetected: RecurringDetected[]
  topTransactions: { date: string; amount: number; note: string }[]
}

export interface CategoryStat {
  category: string
  categoryId: string | null
  total: number
  percent: number
  count: number
  trend: number // percent change vs previous period
}

export interface BudgetVariance {
  category: string
  budgeted: number
  spent: number
  variance: number
  percent: number
}

export interface Anomaly {
  date: string
  amount: number
  note: string
  category: string
  reason: string
}

export interface RecurringDetected {
  title: string
  amount: number
  frequency: string
  count: number
}

export function computeFinanceStats(
  transactions: (Transaction & { category?: Category | null })[],
  previousPeriodTransactions: (Transaction & { category?: Category | null })[],
  budgets: (Budget & { category?: Category | null })[],
  recurringPayments: RecurringPayment[]
): FinanceStats {
  const incomeTransactions = transactions.filter(t => t.type === 'income')
  const expenseTransactions = transactions.filter(t => t.type === 'expense')

  const totalIncome = sum(incomeTransactions.map(t => Number(t.amount)))
  const totalExpenses = sum(expenseTransactions.map(t => Number(t.amount)))
  const savings = totalIncome - totalExpenses
  const savingsRate = totalIncome > 0 ? (savings / totalIncome) * 100 : 0

  // Category breakdown for expenses
  const expensesByCategory = groupBy(expenseTransactions, t => t.category?.name || 'Uncategorized')
  const prevExpensesByCategory = groupBy(
    previousPeriodTransactions.filter(t => t.type === 'expense'),
    t => t.category?.name || 'Uncategorized'
  )

  const categoryBreakdown: CategoryStat[] = Object.entries(expensesByCategory).map(([cat, txns]) => {
    const total = sum(txns.map(t => Number(t.amount)))
    const prevTotal = sum((prevExpensesByCategory[cat] || []).map(t => Number(t.amount)))
    const trend = prevTotal > 0 ? ((total - prevTotal) / prevTotal) * 100 : 0

    return {
      category: cat,
      categoryId: txns[0]?.category_id || null,
      total,
      percent: totalExpenses > 0 ? (total / totalExpenses) * 100 : 0,
      count: txns.length,
      trend,
    }
  }).sort((a, b) => b.total - a.total)

  // Budget variance
  const budgetVariance: BudgetVariance[] = budgets.map(b => {
    const catName = b.category?.name || 'Unknown'
    const spent = sum(
      expenseTransactions
        .filter(t => t.category_id === b.category_id)
        .map(t => Number(t.amount))
    )
    const budgeted = Number(b.limit_amount)
    return {
      category: catName,
      budgeted,
      spent,
      variance: budgeted - spent,
      percent: budgeted > 0 ? (spent / budgeted) * 100 : 0,
    }
  })

  // Anomaly detection (simple: transactions > 2x the average for that category)
  const anomalies: Anomaly[] = []
  for (const [cat, txns] of Object.entries(expensesByCategory)) {
    if (txns.length < 3) continue
    const amounts = txns.map(t => Number(t.amount))
    const avg = sum(amounts) / amounts.length
    const threshold = avg * 2.5

    for (const t of txns) {
      if (Number(t.amount) > threshold) {
        anomalies.push({
          date: t.date,
          amount: Number(t.amount),
          note: t.note || '',
          category: cat,
          reason: `Unusually high (${((Number(t.amount) / avg - 1) * 100).toFixed(0)}% above average for ${cat})`,
        })
      }
    }
  }

  // Recurring detection from transactions (group by note + similar amount)
  const recurringCandidates = groupBy(
    expenseTransactions.filter(t => t.note && t.note.length > 2),
    t => `${t.note?.toLowerCase().trim()}_${Math.round(Number(t.amount))}`
  )
  const recurringDetected: RecurringDetected[] = Object.entries(recurringCandidates)
    .filter(([, txns]) => txns.length >= 2)
    .map(([, txns]) => ({
      title: txns[0].note || 'Unknown',
      amount: Number(txns[0].amount),
      frequency: txns.length >= 4 ? 'weekly' : 'monthly',
      count: txns.length,
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 10)

  // Top transactions by amount
  const topTransactions = [...expenseTransactions]
    .sort((a, b) => Number(b.amount) - Number(a.amount))
    .slice(0, 30)
    .map(t => ({
      date: t.date,
      amount: Number(t.amount),
      note: t.note || t.category?.name || 'No description',
    }))

  return {
    totalIncome,
    totalExpenses,
    savings,
    savingsRate,
    categoryBreakdown,
    budgetVariance,
    anomalies,
    recurringDetected,
    topTransactions,
  }
}
