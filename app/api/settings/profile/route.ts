import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(req: NextRequest) {
  try {
    const { userId, username, fullName, bio, privateAccount, youtubeApiKey } = await req.json()

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
    )

    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        username,
        full_name: fullName,
        bio,
      })
      .eq('id', userId)

    if (profileError) return NextResponse.json({ error: profileError.message }, { status: 500 })

    const { data: existing } = await supabase
      .from('user_settings')
      .select('id')
      .eq('id', userId)
      .maybeSingle()

    if (existing) {
      await supabase
        .from('user_settings')
        .update({
          private_account: privateAccount,
          youtube_api_key: youtubeApiKey || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId)
    } else {
      await supabase
        .from('user_settings')
        .insert({
          id: userId,
          private_account: privateAccount,
          youtube_api_key: youtubeApiKey || null,
        })
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}