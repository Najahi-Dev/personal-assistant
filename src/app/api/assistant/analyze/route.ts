import { NextRequest } from 'next/server'
import { getAuthUser, jsonResponse, errorResponse, unauthorizedResponse } from '@/lib/api-helpers'
import { analyzeSchema } from '@/lib/validations'
import { computeFinanceStats } from '@/lib/finance-stats'
import { getDateNDaysAgo, getMonthStart, getMonthEnd } from '@/lib/utils'
import OpenAI from 'openai'

const SYSTEM_PROMPT = `You are a supportive personal finance coach. Your role is to help the user reduce expenses and better manage their budget.

RULES:
- NEVER give investment advice or recommend specific financial products
- NEVER make assumptions about the user's personal situation beyond what the data shows
- Be supportive and encouraging, not judgmental
- Give 3-7 concrete, actionable suggestions to reduce expenses
- Quantify potential savings whenever possible
- Flag overspending, anomalies, and upcoming bills
- Focus on budgeting, expense reduction, and financial habits
- Keep suggestions practical and achievable

You MUST respond in JSON format with this exact schema:
{
  "summary": "Brief overview of the financial situation",
  "key_findings": ["finding1", "finding2", ...],
  "suggestions": [
    {
      "title": "Short suggestion title",
      "why": "Why this matters",
      "how": "How to implement this",
      "estimated_monthly_savings": 0,
      "confidence": "low" | "medium" | "high"
    }
  ],
  "alerts": [
    { "type": "overspend" | "anomaly" | "upcoming_bill", "message": "Alert message" }
  ],
  "explainability": {
    "drivers": [
      {
        "category": "Category name",
        "amount": 0,
        "transactions_sample": [{ "date": "YYYY-MM-DD", "amount": 0, "note": "description" }]
      }
    ]
  }
}

Respond ONLY with valid JSON, no markdown code fences, no extra text.`

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const body = await request.json()
  const parsed = analyzeSchema.safeParse(body)
  if (!parsed.success) return errorResponse(parsed.error.issues.map(i => i.message).join(', '))

  const input = parsed.data

  // Check privacy mode
  if (input.options?.privacy_mode) {
    return jsonResponse({
      summary: 'AI assistant is disabled in privacy mode.',
      key_findings: [],
      suggestions: [],
      alerts: [],
      explainability: { drivers: [] },
    })
  }

  // Check profile-level privacy mode
  const { data: profile } = await supabase.from('profiles').select('privacy_mode, currency').eq('id', user.id).single()
  if (profile?.privacy_mode) {
    return jsonResponse({
      summary: 'AI assistant is disabled because privacy mode is enabled in your settings. Turn it off in Settings to use the AI coach.',
      key_findings: [],
      suggestions: [],
      alerts: [],
      explainability: { drivers: [] },
    })
  }

  // Determine date range
  let dateFrom: string
  let dateTo: string
  const now = new Date()

  if (input.date_from && input.date_to) {
    dateFrom = input.date_from
    dateTo = input.date_to
  } else {
    switch (input.period) {
      case 'week':
        dateFrom = getDateNDaysAgo(7)
        dateTo = now.toISOString().split('T')[0]
        break
      case '90d':
        dateFrom = getDateNDaysAgo(90)
        dateTo = now.toISOString().split('T')[0]
        break
      default: // month
        dateFrom = getMonthStart(now)
        dateTo = getMonthEnd(now)
    }
  }

  // Fetch transactions for the period
  const { data: transactions } = await supabase
    .from('transactions')
    .select('*, category:categories(*)')
    .eq('user_id', user.id)
    .gte('date', dateFrom)
    .lte('date', dateTo)
    .order('date', { ascending: false })

  // Fetch previous period transactions for trend comparison
  const periodDays = Math.ceil((new Date(dateTo).getTime() - new Date(dateFrom).getTime()) / (1000 * 60 * 60 * 24))
  const prevFrom = getDateNDaysAgo(periodDays * 2 + Math.ceil((now.getTime() - new Date(dateTo).getTime()) / (1000 * 60 * 60 * 24)))
  const prevTo = getDateNDaysAgo(periodDays + Math.ceil((now.getTime() - new Date(dateTo).getTime()) / (1000 * 60 * 60 * 24)))

  const { data: prevTransactions } = await supabase
    .from('transactions')
    .select('*, category:categories(*)')
    .eq('user_id', user.id)
    .gte('date', prevFrom)
    .lte('date', prevTo)

  // Fetch budgets
  const { data: budgets } = await supabase
    .from('budgets')
    .select('*, category:categories(*)')
    .eq('user_id', user.id)
    .eq('month', getMonthStart(now))

  // Fetch recurring payments
  const { data: recurring } = await supabase
    .from('recurring_payments')
    .select('*')
    .eq('user_id', user.id)
    .eq('active', true)

  const stats = computeFinanceStats(
    transactions || [],
    prevTransactions || [],
    budgets || [],
    recurring || []
  )

  // Build AI prompt
  const currency = profile?.currency || 'LKR'
  const userPrompt = `
User question: ${input.user_question}

Currency: ${currency}
Period: ${dateFrom} to ${dateTo}

=== FINANCIAL SUMMARY ===
Total Income: ${stats.totalIncome.toFixed(2)} ${currency}
Total Expenses: ${stats.totalExpenses.toFixed(2)} ${currency}
Net Savings: ${stats.savings.toFixed(2)} ${currency}
Savings Rate: ${stats.savingsRate.toFixed(1)}%

=== CATEGORY BREAKDOWN (Expenses) ===
${stats.categoryBreakdown.map(c =>
  `- ${c.category}: ${c.total.toFixed(2)} ${currency} (${c.percent.toFixed(1)}%, ${c.count} transactions, trend: ${c.trend > 0 ? '+' : ''}${c.trend.toFixed(1)}%)`
).join('\n')}

=== BUDGET STATUS ===
${stats.budgetVariance.length > 0
  ? stats.budgetVariance.map(b =>
      `- ${b.category}: Budgeted ${b.budgeted.toFixed(2)}, Spent ${b.spent.toFixed(2)} (${b.percent.toFixed(0)}% used, ${b.variance >= 0 ? 'under' : 'OVER'} by ${Math.abs(b.variance).toFixed(2)})`
    ).join('\n')
  : 'No budgets set.'
}

=== ANOMALIES ===
${stats.anomalies.length > 0
  ? stats.anomalies.map(a =>
      `- ${a.date}: ${a.amount.toFixed(2)} ${currency} on "${a.note}" (${a.reason})`
    ).join('\n')
  : 'No anomalies detected.'
}

=== RECURRING PAYMENTS (from transaction patterns) ===
${stats.recurringDetected.length > 0
  ? stats.recurringDetected.map(r =>
      `- "${r.title}": ~${r.amount.toFixed(2)} ${currency} (${r.frequency}, seen ${r.count} times)`
    ).join('\n')
  : 'No recurring patterns detected.'
}

=== ACTIVE RECURRING BILLS ===
${(recurring || []).map(r => `- ${r.title}: ${Number(r.amount).toFixed(2)} ${currency} (${r.frequency}, next: ${r.next_due_date})`).join('\n') || 'None.'}

=== TOP EXPENSES (up to 30) ===
${stats.topTransactions.slice(0, 20).map(t => `- ${t.date}: ${t.amount.toFixed(2)} ${currency} - "${t.note}"`).join('\n')}
`.trim()

  // Call OpenAI
  if (!process.env.OPENAI_API_KEY) {
    return errorResponse('OpenAI API key not configured', 500)
  }

  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.3,
      max_tokens: 2000,
    })

    const responseText = completion.choices[0]?.message?.content || ''
    let responseJson
    try {
      responseJson = JSON.parse(responseText)
    } catch {
      // Try to extract JSON from response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        responseJson = JSON.parse(jsonMatch[0])
      } else {
        responseJson = {
          summary: responseText,
          key_findings: [],
          suggestions: [],
          alerts: [],
          explainability: { drivers: [] },
        }
      }
    }

    // Add explainability drivers from our stats
    if (!responseJson.explainability || !responseJson.explainability.drivers?.length) {
      responseJson.explainability = {
        drivers: stats.categoryBreakdown.slice(0, 5).map(c => ({
          category: c.category,
          amount: c.total,
          transactions_sample: stats.topTransactions
            .filter(t => t.note?.toLowerCase().includes(c.category.toLowerCase()) || true)
            .slice(0, 3),
        })),
      }
    }

    // Store insight
    const inputHash = Buffer.from(JSON.stringify({ dateFrom, dateTo, question: input.user_question })).toString('base64').slice(0, 64)
    await supabase.from('ai_insights').insert({
      user_id: user.id,
      period_start: dateFrom,
      period_end: dateTo,
      input_hash: inputHash,
      model: completion.model || 'gpt-4o-mini',
      response_json: responseJson,
    })

    return jsonResponse(responseJson)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'AI request failed'
    return errorResponse(message, 500)
  }
}
