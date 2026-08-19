import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(req: NextRequest) {
  try {
    const { friendshipId, accept, userId } = await req.json()

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
    )

    const { data: friendship } = await supabase
      .from('friendships')
      .select('*')
      .eq('id', friendshipId)
      .maybeSingle()

    if (!friendship) return NextResponse.json({ error: 'Friendship not found' }, { status: 404 })
    if (friendship.receiver_id !== userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    if (accept) {
      await supabase
        .from('friendships')
        .update({ status: 'accepted' })
        .eq('id', friendshipId)

      await supabase.from('notifications').insert({
        user_id: friendship.requester_id,
        type: 'friend_accepted',
        from_user_id: userId,
        reference_id: friendshipId,
      })
    } else {
      await supabase
        .from('friendships')
        .delete()
        .eq('id', friendshipId)
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}