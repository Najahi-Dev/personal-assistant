import { describe, it, expect } from 'vitest'
import { computeFinanceStats } from '@/lib/finance-stats'
import type { Transaction, Budget, RecurringPayment, Category } from '@/lib/types'

function makeTx(overrides: Partial<Transaction> & { amount: number; type: 'income' | 'expense'; date: string }): Transaction & { category?: Category } {
  return {
    id: crypto.randomUUID(),
    user_id: 'u1',
    date: overrides.date,
    type: overrides.type,
    amount: overrides.amount,
    category_id: overrides.category_id ?? null,
    note: overrides.note ?? '',
    payment_method: '',
    tags: [],
    attachment_url: '',
    created_at: '',
    updated_at: '',
    category: overrides.category_id ? { id: overrides.category_id, user_id: 'u1', name: overrides.note || 'Cat', type: overrides.type === 'income' ? 'income' : 'expense', color: null, created_at: '' } : undefined,
    ...overrides,
  }
}

describe('computeFinanceStats', () => {
  it('returns zeros for empty transactions', () => {
    const stats = computeFinanceStats([], [], [], [])
    expect(stats.totalIncome).toBe(0)
    expect(stats.totalExpenses).toBe(0)
    expect(stats.savings).toBe(0)
    expect(stats.savingsRate).toBe(0)
    expect(stats.categoryBreakdown).toEqual([])
    expect(stats.budgetVariance).toEqual([])
    expect(stats.anomalies).toEqual([])
    expect(stats.recurringDetected).toEqual([])
    expect(stats.topTransactions).toEqual([])
  })

  it('calculates totals correctly', () => {
    const txns = [
      makeTx({ amount: 5000, type: 'income', date: '2024-01-15' }),
      makeTx({ amount: 3000, type: 'income', date: '2024-01-20' }),
      makeTx({ amount: 1500, type: 'expense', date: '2024-01-10', note: 'Groceries', category_id: 'c1' }),
      makeTx({ amount: 500, type: 'expense', date: '2024-01-12', note: 'Transport', category_id: 'c2' }),
    ]

    const stats = computeFinanceStats(txns, [], [], [])
    expect(stats.totalIncome).toBe(8000)
    expect(stats.totalExpenses).toBe(2000)
    expect(stats.savings).toBe(6000)
    expect(stats.savingsRate).toBe(75)
  })

  it('computes category breakdown with percentages', () => {
    const txns = [
      makeTx({ amount: 600, type: 'expense', date: '2024-01-10', note: 'Food', category_id: 'c1' }),
      makeTx({ amount: 400, type: 'expense', date: '2024-01-12', note: 'Food', category_id: 'c1' }),
      makeTx({ amount: 500, type: 'expense', date: '2024-01-13', note: 'Transport', category_id: 'c2' }),
    ]

    const stats = computeFinanceStats(txns, [], [], [])
    expect(stats.categoryBreakdown.length).toBe(2)

    const food = stats.categoryBreakdown.find(c => c.category === 'Food')
    expect(food).toBeDefined()
    expect(food!.total).toBe(1000)
    expect(food!.count).toBe(2)
    expect(food!.percent).toBeCloseTo(66.67, 0)

    const transport = stats.categoryBreakdown.find(c => c.category === 'Transport')
    expect(transport).toBeDefined()
    expect(transport!.total).toBe(500)
    expect(transport!.percent).toBeCloseTo(33.33, 0)
  })

  it('computes trend vs previous period', () => {
    const current = [
      makeTx({ amount: 1200, type: 'expense', date: '2024-02-10', note: 'Food', category_id: 'c1' }),
    ]
    const previous = [
      makeTx({ amount: 1000, type: 'expense', date: '2024-01-10', note: 'Food', category_id: 'c1' }),
    ]

    const stats = computeFinanceStats(current, previous, [], [])
    const food = stats.categoryBreakdown.find(c => c.category === 'Food')
    expect(food).toBeDefined()
    expect(food!.trend).toBeCloseTo(20, 0) // 20% increase
  })

  it('detects budget variance', () => {
    const txns = [
      makeTx({ amount: 800, type: 'expense', date: '2024-01-05', note: 'Food', category_id: 'c1' }),
      makeTx({ amount: 300, type: 'expense', date: '2024-01-15', note: 'Food', category_id: 'c1' }),
    ]
    const budgets: (Budget & { category?: Category })[] = [
      {
        id: 'b1',
        user_id: 'u1',
        month: '2024-01-01',
        category_id: 'c1',
        limit_amount: 1000,
        created_at: '',
        updated_at: '',
        category: { id: 'c1', user_id: 'u1', name: 'Food', type: 'expense', color: null, created_at: '' },
      },
    ]

    const stats = computeFinanceStats(txns, [], budgets, [])
    expect(stats.budgetVariance.length).toBe(1)
    expect(stats.budgetVariance[0].budgeted).toBe(1000)
    expect(stats.budgetVariance[0].spent).toBe(1100)
    expect(stats.budgetVariance[0].variance).toBe(-100)
    expect(stats.budgetVariance[0].percent).toBeCloseTo(110, 0)
  })

  it('detects anomalies', () => {
    const foodCategory: Category = { id: 'c1', user_id: 'u1', name: 'Food', type: 'expense', color: null, created_at: '' }
    const txns = [
      { ...makeTx({ amount: 100, type: 'expense', date: '2024-01-01', note: 'Lunch', category_id: 'c1' }), category: foodCategory },
      { ...makeTx({ amount: 120, type: 'expense', date: '2024-01-05', note: 'Lunch', category_id: 'c1' }), category: foodCategory },
      { ...makeTx({ amount: 110, type: 'expense', date: '2024-01-10', note: 'Lunch', category_id: 'c1' }), category: foodCategory },
      { ...makeTx({ amount: 90, type: 'expense', date: '2024-01-15', note: 'Lunch', category_id: 'c1' }), category: foodCategory },
      { ...makeTx({ amount: 800, type: 'expense', date: '2024-01-20', note: 'Big Lunch', category_id: 'c1' }), category: foodCategory },
    ]

    const stats = computeFinanceStats(txns, [], [], [])
    expect(stats.anomalies.length).toBeGreaterThanOrEqual(1)
    expect(stats.anomalies[0].amount).toBe(800)
    expect(stats.anomalies[0].reason).toContain('above average')
  })

  it('detects recurring transactions', () => {
    const txns = [
      makeTx({ amount: 2500, type: 'expense', date: '2024-01-01', note: 'Netflix Subscription', category_id: 'c1' }),
      makeTx({ amount: 2500, type: 'expense', date: '2024-02-01', note: 'Netflix Subscription', category_id: 'c1' }),
      makeTx({ amount: 2500, type: 'expense', date: '2024-03-01', note: 'Netflix Subscription', category_id: 'c1' }),
    ]

    const stats = computeFinanceStats(txns, [], [], [])
    expect(stats.recurringDetected.length).toBeGreaterThanOrEqual(1)
    expect(stats.recurringDetected[0].title).toBe('Netflix Subscription')
    expect(stats.recurringDetected[0].amount).toBe(2500)
    expect(stats.recurringDetected[0].count).toBe(3)
  })

  it('returns top transactions sorted by amount', () => {
    const txns = [
      makeTx({ amount: 500, type: 'expense', date: '2024-01-01', note: 'A' }),
      makeTx({ amount: 2000, type: 'expense', date: '2024-01-05', note: 'B' }),
      makeTx({ amount: 100, type: 'expense', date: '2024-01-10', note: 'C' }),
    ]

    const stats = computeFinanceStats(txns, [], [], [])
    expect(stats.topTransactions.length).toBe(3)
    expect(stats.topTransactions[0].amount).toBe(2000)
    expect(stats.topTransactions[1].amount).toBe(500)
    expect(stats.topTransactions[2].amount).toBe(100)
  })

  it('handles zero income gracefully for savings rate', () => {
    const txns = [
      makeTx({ amount: 500, type: 'expense', date: '2024-01-01', note: 'Expense' }),
    ]
    const stats = computeFinanceStats(txns, [], [], [])
    expect(stats.savingsRate).toBe(0)
    expect(stats.savings).toBe(-500)
  })
})
