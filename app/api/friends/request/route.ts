import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(req: NextRequest) {
  try {
    const { requesterId, receiverId } = await req.json()

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
    )

    // Create friendship
    const { data: friendship, error } = await supabase
      .from('friendships')
      .insert({
        requester_id: requesterId,
        receiver_id: receiverId,
        status: 'pending',
      })
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Create notification
    await supabase.from('notifications').insert({
      user_id: receiverId,
      type: 'friend_request',
      from_user_id: requesterId,
      reference_id: friendship.id,
    })

    // Get requester username for email
    const { data: requester } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', requesterId)
      .single()

    // Get receiver email
    const { data: receiverAuth } = await supabase.auth.admin.getUserById(receiverId)
    const receiverEmail = receiverAuth?.user?.email

    // Send email notification
    if (receiverEmail) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: 'Nova Elite <elite.nova.1230@gmail.com>',
          to: receiverEmail,
          subject: `${requester?.username} sent you a friend request on Nova Elite`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #18181b; color: white; padding: 32px; border-radius: 16px;">
              <h1 style="color: #7c3aed; margin-bottom: 8px;">Nova Elite</h1>
              <p style="color: #a1a1aa; margin-bottom: 24px;">You have a new friend request</p>
              <p style="font-size: 18px;"><strong>${requester?.username}</strong> wants to be your friend on Nova Elite.</p>
              <a href="https://elite-nova.vercel.app/notifications" style="display: inline-block; margin-top: 24px; background: #7c3aed; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">View Request</a>
            </div>
          `,
        }),
      })
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}