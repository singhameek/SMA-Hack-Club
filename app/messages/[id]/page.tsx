'use client'
export const dynamic = 'force-dynamic'
import { useEffect, useState, useRef, use } from 'react'
import { getSupabase } from '../../../lib/supabase'

export default function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: conversationId } = use(params)
  const [user, setUser] = useState<any>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [convoName, setConvoName] = useState('')
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)
  const [replyTo, setReplyTo] = useState<any>(null)
  const [showOptions, setShowOptions] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const init = async () => {
      const supabase = getSupabase()
      const { data } = await supabase.auth.getUser()
      if (!data.user) { window.location.href = '/'; return }
      setUser(data.user)
      await fetchMessages(data.user.id)
      await fetchConvoName(data.user.id)
      setLoading(false)

      const channel = supabase
        .channel(`messages:${conversationId}`)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        }, async (payload: any) => {
          const { data: msgData } = await supabase
            .from('messages')
            .select('*, profiles(username, avatar_url)')
            .eq('id', payload.new.id)
            .single()
          if (msgData) setMessages(prev => [...prev, msgData])
        })
        .subscribe()

      return () => { supabase.removeChannel(channel) }
    }
    init()
  }, [conversationId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const fetchMessages = async (userId: string) => {
    try {
      const res = await fetch(`/api/messages/list?conversationId=${conversationId}&userId=${userId}`)
      const data = await res.json()
      if (data.messages) setMessages(data.messages)
    } catch (err) {
      console.error('Failed to fetch messages:', err)
    }
  }

  const fetchConvoName = async (userId: string) => {
    try {
      const res = await fetch(`/api/conversations/get?conversationId=${conversationId}&userId=${userId}`)
      const data = await res.json()
      if (data.name) setConvoName(data.name)
    } catch (err) {
      console.error('Failed to fetch convo name:', err)
    }
  }

  const sendMessage = async () => {
    if (!newMessage.trim() || sending) return
    setSending(true)
    try {
      const res = await fetch('/api/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId,
          senderId: user?.id,
          content: newMessage.trim(),
          replyToId: replyTo?.id ?? null,
          replyToContent: replyTo?.content ?? null,
          replyToUsername: replyTo?.profiles?.username ?? null,
        }),
      })
      const result = await res.json()
      if (result.error) alert('Failed to send: ' + result.error)
      else {
        setNewMessage('')
        setReplyTo(null)
        if (result.message) setMessages(prev => [...prev, result.message])
      }
    } catch (err: any) {
      alert('Failed to send: ' + err.message)
    }
    setSending(false)
  }

  const deleteMessage = async (messageId: string, senderId: string) => {
    if (senderId !== user?.id) return
    if (!confirm('Delete this message?')) return
    const res = await fetch('/api/messages/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messageId, userId: user.id }),
    })
    const result = await res.json()
    if (result.success) setMessages(prev => prev.filter(m => m.id !== messageId))
  }

  const deleteConversation = async () => {
    if (!confirm('Delete this entire conversation? This cannot be undone.')) return
    const res = await fetch('/api/conversations/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversationId, userId: user.id }),
    })
    const result = await res.json()
    if (result.success) window.location.href = '/messages'
    else alert('Failed to delete conversation')
  }

  if (loading) return (
    <div className="h-screen bg-black flex items-center justify-center">
      <p className="text-zinc-500">Loading...</p>
    </div>
  )

  return (
    <div className="h-screen bg-black text-white flex flex-col">
      <nav className="bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex items-center gap-4 shrink-0">
        <button onClick={() => window.location.href = '/messages'} className="text-zinc-400 hover:text-white">←</button>
        <div className="w-9 h-9 rounded-full bg-violet-600 flex items-center justify-center font-bold shrink-0">
          {convoName?.[0]?.toUpperCase()}
        </div>
        <h1 className="text-white font-semibold flex-1">{convoName || 'Loading...'}</h1>
        <div className="relative">
          <button onClick={() => setShowOptions(!showOptions)} className="text-zinc-400 hover:text-white text-lg">···</button>
          {showOptions && (
            <div className="absolute right-0 top-8 bg-zinc-800 rounded-xl shadow-lg z-10 overflow-hidden min-w-48">
              <button
                onClick={() => { deleteConversation(); setShowOptions(false) }}
                className="w-full text-left px-4 py-3 text-sm hover:bg-zinc-700 text-red-400"
              >
                🗑️ Delete Conversation
              </button>
            </div>
          )}
        </div>
      </nav>

      <div className="flex-1 overflow-y-auto px-4 py-4 scrollbar-hide">
        {messages.length === 0 && (
          <p className="text-zinc-500 text-center mt-8 text-sm">No messages yet. Say hello!</p>
        )}
        {messages.map(msg => {
          const isOwn = msg.sender_id === user?.id
          return (
            <div key={msg.id} className={`flex mb-3 ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-xs lg:max-w-md flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
                {!isOwn && (
                  <p className="text-zinc-500 text-xs mb-1 ml-1">{msg.profiles?.username}</p>
                )}
                {msg.reply_to_content && (
                  <div className={`text-xs px-3 py-1.5 rounded-lg mb-1 border-l-2 border-violet-500 bg-zinc-800 max-w-full ${isOwn ? 'text-right' : 'text-left'}`}>
                    <p className="text-violet-400 font-semibold">{msg.reply_to_username}</p>
                    <p className="text-zinc-400 truncate">{msg.reply_to_content}</p>
                  </div>
                )}
                <div
                  className={`px-4 py-2 rounded-2xl text-sm ${isOwn ? 'bg-violet-600 text-white rounded-br-sm' : 'bg-zinc-800 text-white rounded-bl-sm'}`}
                >
                  {msg.content}
                </div>
                <div className={`flex gap-2 mt-1 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
                  <button
                    onClick={() => setReplyTo(msg)}
                    className="text-zinc-500 hover:text-zinc-300 text-xs"
                  >
                    Reply
                  </button>
                  {isOwn && (
                    <button
                      onClick={() => deleteMessage(msg.id, msg.sender_id)}
                      className="text-zinc-500 hover:text-red-400 text-xs"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {replyTo && (
        <div className="bg-zinc-800 border-t border-zinc-700 px-4 py-2 flex items-center justify-between shrink-0">
          <div>
            <p className="text-violet-400 text-xs font-semibold">Replying to {replyTo.profiles?.username}</p>
            <p className="text-zinc-400 text-xs truncate max-w-xs">{replyTo.content}</p>
          </div>
          <button onClick={() => setReplyTo(null)} className="text-zinc-400 hover:text-white text-lg ml-4">✕</button>
        </div>
      )}

      <div className="bg-zinc-900 border-t border-zinc-800 px-4 py-3 flex gap-3 items-center shrink-0">
        <input
          className="flex-1 bg-zinc-800 text-white rounded-full px-4 py-2 outline-none text-sm"
          placeholder={replyTo ? `Reply to ${replyTo.profiles?.username}...` : 'Message...'}
          value={newMessage}
          onChange={e => setNewMessage(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && sendMessage()}
        />
        <button
          onClick={sendMessage}
          disabled={sending}
          className="bg-violet-600 hover:bg-violet-700 disabled:bg-zinc-700 text-white px-4 py-2 rounded-full text-sm font-semibold transition"
        >
          {sending ? '...' : 'Send'}
        </button>
      </div>
    </div>
  )
}