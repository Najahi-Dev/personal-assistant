import { NextRequest } from 'next/server'
import { getAuthUser, jsonResponse, errorResponse, unauthorizedResponse } from '@/lib/api-helpers'
import Papa from 'papaparse'

export async function GET(request: NextRequest) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const { searchParams } = new URL(request.url)
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  let query = supabase
    .from('transactions')
    .select('date, type, amount, note, payment_method, tags, category:categories(name)')
    .eq('user_id', user.id)
    .order('date', { ascending: false })

  if (from) query = query.gte('date', from)
  if (to) query = query.lte('date', to)

  const { data, error } = await query
  if (error) return errorResponse(error.message, 500)

  const csvData = (data || []).map((t: Record<string, unknown>) => ({
    date: t.date,
    type: t.type,
    amount: t.amount,
    category: (t.category as { name: string } | null)?.name || '',
    note: t.note,
    payment_method: t.payment_method,
    tags: (t.tags as string[])?.join(';') || '',
  }))

  const csv = Papa.unparse(csvData)

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="transactions-${new Date().toISOString().split('T')[0]}.csv"`,
    },
  })
}
