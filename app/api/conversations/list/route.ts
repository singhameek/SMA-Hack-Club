import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId')
    if (!userId) return NextResponse.json({ error: 'No userId' }, { status: 400 })

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
    )

    const { data: memberRows } = await supabase
      .from('conversation_members')
      .select('conversation_id')
      .eq('user_id', userId)

    if (!memberRows || memberRows.length === 0) {
      return NextResponse.json({ conversations: [] })
    }

    const ids = memberRows.map((r: any) => r.conversation_id)

    const { data: conversations } = await supabase
      .from('conversations')
      .select('*, conversation_members(user_id, profiles(username, avatar_url))')
      .in('id', ids)
      .order('created_at', { ascending: false })

    return NextResponse.json({ conversations: conversations ?? [] })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}