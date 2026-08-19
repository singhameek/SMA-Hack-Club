import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId')
    if (!userId) return NextResponse.json({ error: 'Missing userId' }, { status: 400 })

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
    )

    const { data: friendships } = await supabase
      .from('friendships')
      .select('id, requester_id, created_at')
      .eq('receiver_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })

    if (!friendships || friendships.length === 0) {
      return NextResponse.json({ requests: [] })
    }

    const requesterIds = friendships.map(f => f.requester_id)

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, username, avatar_url')
      .in('id', requesterIds)

    const requests = friendships.map(f => ({
      ...f,
      profiles: profiles?.find(p => p.id === f.requester_id) ?? null,
    }))

    return NextResponse.json({ requests })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}