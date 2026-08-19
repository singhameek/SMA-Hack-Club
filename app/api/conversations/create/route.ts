import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(req: NextRequest) {
  try {
    const { userId, selectedUsers, isGroup, groupName } = await req.json()

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
    )

    // For direct messages, check if conversation already exists
    if (!isGroup && selectedUsers.length === 1) {
      const otherUserId = selectedUsers[0].id

      const { data: myConvos } = await supabase
        .from('conversation_members')
        .select('conversation_id')
        .eq('user_id', userId)

      const { data: theirConvos } = await supabase
        .from('conversation_members')
        .select('conversation_id')
        .eq('user_id', otherUserId)

      if (myConvos && theirConvos) {
        const myIds = myConvos.map((r: any) => r.conversation_id)
        const theirIds = theirConvos.map((r: any) => r.conversation_id)
        const shared = myIds.find((id: string) => theirIds.includes(id))

        if (shared) {
          const { data: convo } = await supabase
            .from('conversations')
            .select('id, is_group')
            .eq('id', shared)
            .single()

          if (convo && !convo.is_group) {
            return NextResponse.json({ conversationId: shared })
          }
        }
      }
    }

    // Create new conversation
    const { data: convo, error: convoError } = await supabase
      .from('conversations')
      .insert({
        is_group: isGroup,
        name: isGroup ? groupName || 'Group Chat' : null,
      })
      .select()
      .single()

    if (convoError) return NextResponse.json({ error: convoError.message }, { status: 500 })

    const members = [userId, ...selectedUsers.map((u: any) => u.id)]
    const { error: memberError } = await supabase
      .from('conversation_members')
      .insert(members.map((uid: string) => ({
        conversation_id: convo.id,
        user_id: uid,
      })))

    if (memberError) return NextResponse.json({ error: memberError.message }, { status: 500 })

    return NextResponse.json({ conversationId: convo.id })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}