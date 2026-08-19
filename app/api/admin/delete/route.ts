import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(req: NextRequest) {
  try {
    const { type, id, userId } = await req.json()

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
    )

    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', userId)
      .single()

    if (!profile?.is_admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await supabase.from('admin_actions').insert({
      admin_id: userId,
      target_id: id,
      target_type: type,
      action: 'delete',
    })

    if (type === 'posts') {
      await supabase.from('likes').delete().eq('post_id', id)
      await supabase.from('comments').delete().eq('post_id', id)
      await supabase.from('posts').delete().eq('id', id)
    } else {
      await supabase.from('reels').delete().eq('id', id)
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}