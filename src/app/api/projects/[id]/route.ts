import { NextRequest } from 'next/server'
import { getAuthUser, jsonResponse, errorResponse, unauthorizedResponse } from '@/lib/api-helpers'
import { projectSchema } from '@/lib/validations'

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()
  const { id } = await params

  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (error) return errorResponse('Project not found', 404)
  return jsonResponse(data)
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()
  const { id } = await params

  const body = await request.json()
  const parsed = projectSchema.partial().safeParse(body)
  if (!parsed.success) return errorResponse(parsed.error.issues.map(i => i.message).join(', '))

  const { data, error } = await supabase
    .from('projects')
    .update(parsed.data)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) return errorResponse(error.message, 500)
  return jsonResponse(data)
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()
  const { id } = await params

  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return errorResponse(error.message, 500)
  return jsonResponse({ success: true })
}
