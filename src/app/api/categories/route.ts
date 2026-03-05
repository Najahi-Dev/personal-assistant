import { NextRequest } from 'next/server'
import { getAuthUser, jsonResponse, errorResponse, unauthorizedResponse } from '@/lib/api-helpers'
import { categorySchema } from '@/lib/validations'

export async function GET() {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', user.id)
    .order('name')

  if (error) return errorResponse(error.message, 500)
  return jsonResponse(data)
}

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const body = await request.json()
  const parsed = categorySchema.safeParse(body)
  if (!parsed.success) return errorResponse(parsed.error.issues.map(i => i.message).join(', '))

  const { data, error } = await supabase
    .from('categories')
    .insert({ ...parsed.data, user_id: user.id })
    .select()
    .single()

  if (error) return errorResponse(error.message, 500)
  return jsonResponse(data, 201)
}
