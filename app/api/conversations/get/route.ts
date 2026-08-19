import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const conversationId = searchParams.get('conversationId')
    const userId = searchParams.get('userId')

    if (!conversationId || !userId) {
      return NextResponse.json({ error: 'Missing params' }, { status: 400 })
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
    )

    const { data: convo } = await supabase
      .from('conversations')
      .select('*, conversation_members(user_id, profiles(username))')
      .eq('id', conversationId)
      .single()

    if (!convo) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    let name = 'Unknown'
    if (convo.is_group) {
      name = convo.name || 'Group Chat'
    } else {
      const other = convo.conversation_members?.find(
        (m: any) => m.user_id !== userId
      )
      name = other?.profiles?.username ?? 'Unknown'
    }

    return NextResponse.json({ name })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}