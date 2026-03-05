import { NextRequest } from 'next/server'
import { getAuthUser, jsonResponse, errorResponse, unauthorizedResponse } from '@/lib/api-helpers'
import { projectSchema } from '@/lib/validations'

export async function GET() {
  const { user, supabase, error } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const { data, error: dbError } = await supabase
    .from('projects')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (dbError) return errorResponse(dbError.message, 500)
  return jsonResponse(data)
}

export async function POST(request: NextRequest) {
  const { user, supabase, error } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const body = await request.json()
  const parsed = projectSchema.safeParse(body)
  if (!parsed.success) return errorResponse(parsed.error.issues.map(i => i.message).join(', '))

  const { data, error: dbError } = await supabase
    .from('projects')
    .insert({ ...parsed.data, user_id: user.id })
    .select()
    .single()

  if (dbError) return errorResponse(dbError.message, 500)
  return jsonResponse(data, 201)
}
