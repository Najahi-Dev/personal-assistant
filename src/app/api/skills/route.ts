import { NextRequest } from 'next/server'
import { getAuthUser, jsonResponse, errorResponse, unauthorizedResponse } from '@/lib/api-helpers'
import { skillLogSchema } from '@/lib/validations'

export async function GET(request: NextRequest) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const { searchParams } = new URL(request.url)
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  let query = supabase
    .from('skill_logs')
    .select('*')
    .eq('user_id', user.id)
    .order('date', { ascending: false })

  if (from) query = query.gte('date', from)
  if (to) query = query.lte('date', to)

  const { data, error } = await query
  if (error) return errorResponse(error.message, 500)
  return jsonResponse(data)
}

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const body = await request.json()
  const parsed = skillLogSchema.safeParse(body)
  if (!parsed.success) return errorResponse(parsed.error.issues.map(i => i.message).join(', '))

  const { data, error } = await supabase
    .from('skill_logs')
    .insert({ ...parsed.data, user_id: user.id })
    .select()
    .single()

  if (error) return errorResponse(error.message, 500)
  return jsonResponse(data, 201)
}
