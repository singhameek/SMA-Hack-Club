import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(req: NextRequest) {
  try {
    const { userId, mediaUrl, mediaUrls, mediaType, caption, isReel } = await req.json()
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
    )

    if (isReel) {
      const { error } = await supabase.from('reels').insert({
        user_id: userId,
        caption,
        video_url: mediaUrl,
      })
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    } else {
      const { error } = await supabase.from('posts').insert({
        user_id: userId,
        caption,
        media_url: mediaUrl,
        media_urls: mediaUrls ?? [mediaUrl],
        media_type: mediaType,
      })
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}