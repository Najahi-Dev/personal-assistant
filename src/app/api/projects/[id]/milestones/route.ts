import { NextRequest } from 'next/server'
import { getAuthUser, jsonResponse, errorResponse, unauthorizedResponse } from '@/lib/api-helpers'
import { milestoneSchema } from '@/lib/validations'

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()
  const { id } = await params

  // Verify project ownership
  const { data: project } = await supabase.from('projects').select('id').eq('id', id).eq('user_id', user.id).single()
  if (!project) return errorResponse('Project not found', 404)

  const { data, error } = await supabase
    .from('project_milestones')
    .select('*')
    .eq('project_id', id)
    .order('due_date', { ascending: true, nullsFirst: false })

  if (error) return errorResponse(error.message, 500)
  return jsonResponse(data)
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()
  const { id } = await params

  const { data: project } = await supabase.from('projects').select('id').eq('id', id).eq('user_id', user.id).single()
  if (!project) return errorResponse('Project not found', 404)

  const body = await request.json()
  const parsed = milestoneSchema.safeParse(body)
  if (!parsed.success) return errorResponse(parsed.error.issues.map(i => i.message).join(', '))

  const { data, error } = await supabase
    .from('project_milestones')
    .insert({ ...parsed.data, project_id: id })
    .select()
    .single()

  if (error) return errorResponse(error.message, 500)
  return jsonResponse(data, 201)
}
