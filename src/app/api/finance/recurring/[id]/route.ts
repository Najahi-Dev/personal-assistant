import { NextRequest } from 'next/server'
import { getAuthUser, jsonResponse, errorResponse, unauthorizedResponse } from '@/lib/api-helpers'
import { recurringPaymentSchema } from '@/lib/validations'

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()
  const { id } = await params

  const body = await request.json()
  const parsed = recurringPaymentSchema.partial().safeParse(body)
  if (!parsed.success) return errorResponse(parsed.error.issues.map(i => i.message).join(', '))

  const { data, error } = await supabase
    .from('recurring_payments')
    .update(parsed.data)
    .eq('id', id)
    .eq('user_id', user.id)
    .select('*, category:categories(*)')
    .single()

  if (error) return errorResponse(error.message, 500)
  return jsonResponse(data)
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()
  const { id } = await params

  const { error } = await supabase.from('recurring_payments').delete().eq('id', id).eq('user_id', user.id)
  if (error) return errorResponse(error.message, 500)
  return jsonResponse({ success: true })
}
