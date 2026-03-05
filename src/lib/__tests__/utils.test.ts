import { describe, it, expect } from 'vitest'
import {
  formatCurrency,
  formatDate,
  getMonthStart,
  getMonthEnd,
  daysUntil,
  getDateNDaysAgo,
  toISODate,
  groupBy,
  sum,
  cn,
} from '@/lib/utils'

describe('cn', () => {
  it('merges class names', () => {
    expect(cn('foo', 'bar')).toBe('foo bar')
  })

  it('handles conditional classes', () => {
    expect(cn('base', false && 'hidden', 'visible')).toBe('base visible')
  })

  it('merges tailwind classes', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4')
  })
})

describe('formatCurrency', () => {
  it('formats LKR by default', () => {
    const result = formatCurrency(1000)
    expect(result).toContain('1,000')
  })

  it('formats USD', () => {
    const result = formatCurrency(1234.56, 'USD', 'en-US')
    expect(result).toContain('$')
    expect(result).toContain('1,234.56')
  })
})

describe('formatDate', () => {
  it('formats a date string', () => {
    const result = formatDate('2024-03-15')
    expect(result).toBeTruthy()
    expect(typeof result).toBe('string')
  })
})

describe('getMonthStart', () => {
  it('returns first day of current month for no args', () => {
    const result = getMonthStart()
    expect(result).toMatch(/^\d{4}-\d{2}-01$/)
  })

  it('returns correct month start for a given date', () => {
    const result = getMonthStart(new Date('2024-06-15'))
    expect(result).toBe('2024-06-01')
  })
})

describe('getMonthEnd', () => {
  it('returns last day of month', () => {
    const result = getMonthEnd(new Date('2024-02-10'))
    expect(result).toBe('2024-02-29')
  })

  it('handles 30-day month', () => {
    const result = getMonthEnd(new Date('2024-04-15'))
    expect(result).toBe('2024-04-30')
  })
})

describe('daysUntil', () => {
  it('returns positive for future date', () => {
    const future = new Date()
    future.setDate(future.getDate() + 5)
    expect(daysUntil(toISODate(future))).toBe(5)
  })

  it('returns negative for past date', () => {
    const past = new Date()
    past.setDate(past.getDate() - 3)
    expect(daysUntil(toISODate(past))).toBe(-3)
  })

  it('returns 0 for today', () => {
    expect(daysUntil(toISODate(new Date()))).toBe(0)
  })
})

describe('getDateNDaysAgo', () => {
  it('returns date in ISO format', () => {
    const result = getDateNDaysAgo(10)
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe('toISODate', () => {
  it('converts Date to ISO date string', () => {
    const result = toISODate(new Date('2024-06-15T10:30:00Z'))
    expect(result).toBe('2024-06-15')
  })
})

describe('groupBy', () => {
  it('groups items by key function', () => {
    const items = [
      { name: 'a', type: 'x' },
      { name: 'b', type: 'y' },
      { name: 'c', type: 'x' },
    ]
    const result = groupBy(items, (i) => i.type)
    expect(Object.keys(result)).toEqual(['x', 'y'])
    expect(result['x'].length).toBe(2)
    expect(result['y'].length).toBe(1)
  })

  it('returns empty object for empty array', () => {
    expect(groupBy([], () => 'a')).toEqual({})
  })
})

describe('sum', () => {
  it('sums numbers', () => {
    expect(sum([1, 2, 3, 4])).toBe(10)
  })

  it('returns 0 for empty array', () => {
    expect(sum([])).toBe(0)
  })

  it('handles decimal numbers', () => {
    expect(sum([0.1, 0.2, 0.3])).toBeCloseTo(0.6)
  })
})
