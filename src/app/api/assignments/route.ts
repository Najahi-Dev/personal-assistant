import { NextRequest } from 'next/server'
import { getAuthUser, jsonResponse, errorResponse, unauthorizedResponse } from '@/lib/api-helpers'
import { assignmentSchema } from '@/lib/validations'

export async function GET(request: NextRequest) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const { searchParams } = new URL(request.url)
  const semester = searchParams.get('semester')
  const status = searchParams.get('status')
  const priority = searchParams.get('priority')

  let query = supabase
    .from('assignments')
    .select('*')
    .eq('user_id', user.id)
    .order('due_date', { ascending: true, nullsFirst: false })

  if (semester) query = query.eq('semester', semester)
  if (status) query = query.eq('status', status)
  if (priority) query = query.eq('priority', priority)

  const { data, error } = await query
  if (error) return errorResponse(error.message, 500)
  return jsonResponse(data)
}

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const body = await request.json()
  const parsed = assignmentSchema.safeParse(body)
  if (!parsed.success) return errorResponse(parsed.error.issues.map(i => i.message).join(', '))

  const { data, error } = await supabase
    .from('assignments')
    .insert({ ...parsed.data, user_id: user.id })
    .select()
    .single()

  if (error) return errorResponse(error.message, 500)
  return jsonResponse(data, 201)
}
