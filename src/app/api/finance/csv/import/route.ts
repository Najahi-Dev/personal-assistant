import { NextRequest } from 'next/server'
import { getAuthUser, jsonResponse, errorResponse, unauthorizedResponse } from '@/lib/api-helpers'
import Papa from 'papaparse'
import { z } from 'zod/v4'

const csvRowSchema = z.object({
  date: z.string().min(1),
  type: z.enum(['income', 'expense']),
  amount: z.string().min(1),
  category: z.string().optional().default(''),
  note: z.string().optional().default(''),
  payment_method: z.string().optional().default(''),
  tags: z.string().optional().default(''),
})

export async function POST(request: NextRequest) {
  const { user, supabase } = await getAuthUser()
  if (!user) return unauthorizedResponse()

  const formData = await request.formData()
  const file = formData.get('file') as File | null
  if (!file) return errorResponse('No file uploaded')

  const text = await file.text()
  const { data: rows, errors: parseErrors } = Papa.parse(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h: string) => h.trim().toLowerCase().replace(/\s+/g, '_'),
  })

  if (parseErrors.length > 0) {
    return errorResponse(`CSV parse errors: ${parseErrors.map(e => e.message).join(', ')}`)
  }

  // Get existing categories
  const { data: existingCategories } = await supabase
    .from('categories')
    .select('id, name, type')
    .eq('user_id', user.id)

  const categoryMap = new Map<string, string>()
  for (const cat of existingCategories || []) {
    categoryMap.set(`${cat.name.toLowerCase()}_${cat.type}`, cat.id)
  }

  const created: unknown[] = []
  const failed: { row: number; error: string }[] = []

  for (let i = 0; i < rows.length; i++) {
    const parsed = csvRowSchema.safeParse(rows[i])
    if (!parsed.success) {
      failed.push({ row: i + 1, error: parsed.error.issues.map(e => e.message).join(', ') })
      continue
    }

    const row = parsed.data
    const amount = parseFloat(row.amount)
    if (isNaN(amount) || amount <= 0) {
      failed.push({ row: i + 1, error: 'Invalid amount' })
      continue
    }

    // Resolve category
    let categoryId: string | null = null
    if (row.category) {
      const key = `${row.category.toLowerCase()}_${row.type}`
      if (categoryMap.has(key)) {
        categoryId = categoryMap.get(key)!
      } else {
        // Create category
        const { data: newCat } = await supabase
          .from('categories')
          .insert({ user_id: user.id, name: row.category, type: row.type })
          .select()
          .single()
        if (newCat) {
          categoryId = newCat.id
          categoryMap.set(key, newCat.id)
        }
      }
    }

    const tags = row.tags ? row.tags.split(';').map((t: string) => t.trim()).filter(Boolean) : []

    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: user.id,
        date: row.date,
        type: row.type,
        amount,
        category_id: categoryId,
        note: row.note,
        payment_method: row.payment_method,
        tags,
      })
      .select()
      .single()

    if (error) {
      failed.push({ row: i + 1, error: error.message })
    } else {
      created.push(data)
    }
  }

  return jsonResponse({
    total: rows.length,
    created: created.length,
    failed: failed.length,
    errors: failed,
  })
}
