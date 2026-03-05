import { NextRequest } from 'next/server'
import { getAuthUser, jsonResponse, errorResponse, unauthorizedResponse } from '@/lib/api-helpers'
import { profileSchema } from '@/lib/validations'

export async function GET() {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error) return errorResponse(error.message, 500)
  return jsonResponse(data)
}

export async function PUT(request: NextRequest) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const body = await request.json()
  const parsed = profileSchema.safeParse(body)
  if (!parsed.success) return errorResponse(parsed.error.issues.map(i => i.message).join(', '))

  const { data, error } = await supabase
    .from('profiles')
    .update(parsed.data)
    .eq('id', user.id)
    .select()
    .single()

  if (error) return errorResponse(error.message, 500)
  return jsonResponse(data)
}

export async function DELETE() {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  // Delete all user data (cascading from auth.users)
  const { error } = await supabase.auth.admin.deleteUser(user.id)
  if (error) {
    // Fallback: delete profile and sign out
    await supabase.from('profiles').delete().eq('id', user.id)
    await supabase.auth.signOut()
    return jsonResponse({ success: true, note: 'Profile deleted, please contact support for full account deletion' })
  }

  return jsonResponse({ success: true })
}
