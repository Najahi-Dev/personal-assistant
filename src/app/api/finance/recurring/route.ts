import { NextRequest } from 'next/server'
import { getAuthUser, jsonResponse, errorResponse, unauthorizedResponse } from '@/lib/api-helpers'
import { recurringPaymentSchema } from '@/lib/validations'

export async function GET() {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const { data, error } = await supabase
    .from('recurring_payments')
    .select('*, category:categories(*)')
    .eq('user_id', user.id)
    .order('next_due_date', { ascending: true })

  if (error) return errorResponse(error.message, 500)
  return jsonResponse(data)
}

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const body = await request.json()
  const parsed = recurringPaymentSchema.safeParse(body)
  if (!parsed.success) return errorResponse(parsed.error.issues.map(i => i.message).join(', '))

  const { data, error } = await supabase
    .from('recurring_payments')
    .insert({ ...parsed.data, user_id: user.id })
    .select('*, category:categories(*)')
    .single()

  if (error) return errorResponse(error.message, 500)
  return jsonResponse(data, 201)
}
