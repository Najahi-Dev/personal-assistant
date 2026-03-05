import { NextRequest } from 'next/server'
import { getAuthUser, jsonResponse, errorResponse, unauthorizedResponse } from '@/lib/api-helpers'
import { budgetSchema } from '@/lib/validations'

export async function GET(request: NextRequest) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const { searchParams } = new URL(request.url)
  const month = searchParams.get('month')

  let query = supabase
    .from('budgets')
    .select('*, category:categories(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (month) query = query.eq('month', month)

  const { data, error } = await query
  if (error) return errorResponse(error.message, 500)
  return jsonResponse(data)
}

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const body = await request.json()
  const parsed = budgetSchema.safeParse(body)
  if (!parsed.success) return errorResponse(parsed.error.issues.map(i => i.message).join(', '))

  // Upsert: update if exists for same user/month/category
  const { data, error } = await supabase
    .from('budgets')
    .upsert(
      { ...parsed.data, user_id: user.id },
      { onConflict: 'user_id,month,category_id' }
    )
    .select('*, category:categories(*)')
    .single()

  if (error) return errorResponse(error.message, 500)
  return jsonResponse(data, 201)
}
