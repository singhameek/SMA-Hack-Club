import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(req: NextRequest) {
  try {
    const { reelId, userId, isAdmin } = await req.json()
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
    )
    const { data: reel } = await supabase
      .from('reels')
      .select('user_id')
      .eq('id', reelId)
      .single()

    if (!reel) return NextResponse.json({ error: 'Reel not found' }, { status: 404 })
    if (reel.user_id !== userId && !isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await supabase.from('reels').delete().eq('id', reelId)
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}