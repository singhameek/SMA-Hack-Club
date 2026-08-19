'use client'
export const dynamic = 'force-dynamic'
import { useEffect, useState } from 'react'
import { getSupabase } from '../../lib/supabase'

export default function MessagesPage() {
  const [user, setUser] = useState<any>(null)
  const [conversations, setConversations] = useState<any[]>([])
  const [showNew, setShowNew] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [groupName, setGroupName] = useState('')
  const [selectedUsers, setSelectedUsers] = useState<any[]>([])
  const [isGroup, setIsGroup] = useState(false)

  useEffect(() => {
    const init = async () => {
      const supabase = getSupabase()
      const { data } = await supabase.auth.getUser()
      if (!data.user) { window.location.href = '/'; return }
      setUser(data.user)
      fetchConversations(data.user.id)
    }
    init()
  }, [])

  const fetchConversations = async (userId: string) => {
    try {
      const res = await fetch(`/api/conversations/list?userId=${userId}`)
      const data = await res.json()
      if (data.conversations) setConversations(data.conversations)
    } catch (err) {
      console.error('Failed to fetch conversations:', err)
    }
  }

  const searchUsers = async (q: string) => {
    setSearchQuery(q)
    if (!q.trim()) { setSearchResults([]); return }
    const supabase = getSupabase()
    const { data } = await supabase
      .from('profiles')
      .select('id, username, avatar_url')
      .ilike('username', `%${q}%`)
      .neq('id', user?.id)
      .limit(10)
    if (data) setSearchResults(data)
  }

  const toggleSelectUser = (profile: any) => {
    setSelectedUsers(prev =>
      prev.find(u => u.id === profile.id)
        ? prev.filter(u => u.id !== profile.id)
        : [...prev, profile]
    )
  }

  const startConversation = async () => {
    if (selectedUsers.length === 0) return
    const isGroupChat = selectedUsers.length > 1 || isGroup

    try {
      const res = await fetch('/api/conversations/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          selectedUsers,
          isGroup: isGroupChat,
          groupName,
        }),
      })
      const result = await res.json()
      if (result.error) {
        alert('Failed to start conversation: ' + result.error)
        return
      }
      window.location.href = `/messages/${result.conversationId}`
    } catch (err: any) {
      alert('Failed to start conversation: ' + err.message)
    }
  }

  const getConvoName = (convo: any) => {
    if (convo.is_group) return convo.name || 'Group Chat'
    const other = convo.conversation_members?.find(
      (m: any) => m.user_id !== user?.id
    )
    return other?.profiles?.username ?? 'Unknown'
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <nav className="fixed top-0 w-full bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex justify-between items-center z-50">
        <button onClick={() => window.location.href = '/feed'} className="text-zinc-400 hover:text-white">← Feed</button>
        <h1 className="text-xl font-bold text-violet-400">Messages</h1>
        <button onClick={() => setShowNew(!showNew)} className="text-violet-400 hover:text-violet-300">+ New</button>
      </nav>

      <div className="max-w-xl mx-auto pt-24 pb-8 px-4">
        {showNew && (
          <div className="bg-zinc-900 rounded-2xl p-4 mb-6">
            <h2 className="text-white font-semibold mb-3">New Conversation</h2>

            <div className="flex gap-2 mb-3">
              <button
                onClick={() => setIsGroup(false)}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold ${!isGroup ? 'bg-violet-600' : 'bg-zinc-800 text-zinc-400'}`}
              >
                Direct
              </button>
              <button
                onClick={() => setIsGroup(true)}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold ${isGroup ? 'bg-violet-600' : 'bg-zinc-800 text-zinc-400'}`}
              >
                Group
              </button>
            </div>

            {isGroup && (
              <input
                className="w-full bg-zinc-800 text-white rounded-lg px-4 py-2 mb-3 outline-none text-sm"
                placeholder="Group name..."
                value={groupName}
                onChange={e => setGroupName(e.target.value)}
              />
            )}

            <input
              className="w-full bg-zinc-800 text-white rounded-lg px-4 py-2 mb-3 outline-none text-sm"
              placeholder="Search for a user..."
              value={searchQuery}
              onChange={e => searchUsers(e.target.value)}
            />

            {selectedUsers.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {selectedUsers.map(u => (
                  <span
                    key={u.id}
                    onClick={() => toggleSelectUser(u)}
                    className="bg-violet-600 text-white text-xs px-3 py-1 rounded-full cursor-pointer"
                  >
                    {u.username} ✕
                  </span>
                ))}
              </div>
            )}

            {searchResults.map(profile => (
              <div
                key={profile.id}
                onClick={() => toggleSelectUser(profile)}
                className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer mb-1 ${selectedUsers.find(u => u.id === profile.id) ? 'bg-violet-900' : 'hover:bg-zinc-800'}`}
              >
                <div className="w-8 h-8 rounded-full bg-violet-600 flex items-center justify-center text-sm font-bold">
                  {profile.username?.[0]?.toUpperCase()}
                </div>
                <span className="text-white text-sm">{profile.username}</span>
              </div>
            ))}

            {selectedUsers.length > 0 && (
              <button
                onClick={startConversation}
                className="w-full bg-violet-600 hover:bg-violet-700 text-white font-semibold py-2 rounded-lg mt-3 transition text-sm"
              >
                Start Conversation
              </button>
            )}
          </div>
        )}

        {conversations.length === 0 && (
          <p className="text-zinc-500 text-center mt-12">No conversations yet. Start one!</p>
        )}

        {conversations.map(convo => (
          <div
            key={convo.id}
            onClick={() => window.location.href = `/messages/${convo.id}`}
            className="flex items-center gap-3 p-4 bg-zinc-900 rounded-2xl mb-3 cursor-pointer hover:bg-zinc-800 transition"
          >
            <div className="w-12 h-12 rounded-full bg-violet-600 flex items-center justify-center text-lg font-bold shrink-0">
              {convo.is_group ? '👥' : getConvoName(convo)?.[0]?.toUpperCase()}
            </div>
            <div>
              <p className="text-white font-semibold">{getConvoName(convo)}</p>
              <p className="text-zinc-500 text-sm">{convo.is_group ? 'Group chat' : 'Direct message'}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}