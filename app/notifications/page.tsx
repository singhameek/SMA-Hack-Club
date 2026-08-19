'use client'
export const dynamic = 'force-dynamic'
import { useEffect, useState } from 'react'
import { getSupabase } from '../../lib/supabase'

const PAGE_SIZE = 10

export default function NotificationsPage() {
  const [user, setUser] = useState<any>(null)
  const [requests, setRequests] = useState<any[]>([])
  const [notifications, setNotifications] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)

  useEffect(() => {
    const init = async () => {
      const supabase = getSupabase()
      const { data } = await supabase.auth.getUser()
      if (!data.user) { window.location.href = '/'; return }
      setUser(data.user)
      fetchRequests(data.user.id)
      fetchNotifications(data.user.id, 0)
    }
    init()
  }, [])

  const fetchRequests = async (userId: string) => {
  try {
    const res = await fetch(`/api/friends/pending?userId=${userId}`)
    const data = await res.json()
    if (data.requests) setRequests(data.requests)
  } catch (err) {
    console.error('Failed to fetch requests:', err)
  }
  setLoading(false)
}

  const fetchNotifications = async (userId: string, pageNum: number) => {
    const supabase = getSupabase()
    const from = pageNum * PAGE_SIZE
    const to = from + PAGE_SIZE - 1

    const { data } = await supabase
  .from('friendships')
  .select('*, profiles!friendships_requester_id_fkey(id, username, avatar_url)')
  .eq('receiver_id', userId)
  .eq('status', 'pending')

    if (data) {
      setNotifications(prev => pageNum === 0 ? data : [...prev, ...data])
      setHasMore(data.length === PAGE_SIZE)
    }

    // Mark all as read
    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', userId)
      .eq('read', false)
  }

  const loadMore = () => {
    const nextPage = page + 1
    setPage(nextPage)
    fetchNotifications(user.id, nextPage)
  }

  const handleRequest = async (friendshipId: string, accept: boolean) => {
    const res = await fetch('/api/friends/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ friendshipId, accept, userId: user.id }),
    })
    const result = await res.json()
    if (result.success) {
      setRequests(prev => prev.filter(r => r.id !== friendshipId))
    }
  }

  const getNotificationText = (n: any) => {
    if (n.type === 'friend_request') return 'sent you a friend request'
    if (n.type === 'friend_accepted') return 'accepted your friend request'
    if (n.type === 'like') return 'liked your post'
    if (n.type === 'comment') return 'commented on your post'
    return 'interacted with you'
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <nav className="fixed top-0 w-full bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex justify-between items-center z-50">
        <button onClick={() => window.location.href = '/feed'} className="text-zinc-400 hover:text-white">← Feed</button>
        <h1 className="text-xl font-bold text-violet-400">Notifications</h1>
        <div className="w-8" />
      </nav>

      <div className="max-w-xl mx-auto pt-24 pb-8 px-4">
        {loading && <p className="text-zinc-500 text-center py-8">Loading...</p>}

        {!loading && requests.length > 0 && (
          <div className="mb-6">
            <h2 className="text-white font-bold mb-3">Friend Requests</h2>
            {requests.map(request => (
              <div key={request.id} className="flex items-center justify-between p-4 bg-zinc-900 rounded-2xl mb-3">
                <div
                  className="flex items-center gap-3 cursor-pointer"
                  onClick={() => window.location.href = `/user/${request.profiles?.id}`}
                >
                  {request.profiles?.avatar_url ? (
                    <img src={request.profiles.avatar_url} alt="avatar" className="w-12 h-12 rounded-full object-cover" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-violet-600 flex items-center justify-center text-lg font-bold shrink-0">
                      {request.profiles?.username?.[0]?.toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="text-white font-semibold">{request.profiles?.username}</p>
                    <p className="text-zinc-500 text-sm">wants to be your friend</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleRequest(request.id, true)}
                    className="bg-violet-600 hover:bg-violet-700 text-white text-sm px-3 py-2 rounded-lg transition"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => handleRequest(request.id, false)}
                    className="bg-zinc-700 hover:bg-zinc-600 text-white text-sm px-3 py-2 rounded-lg transition"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && notifications.length > 0 && (
          <div>
            <h2 className="text-white font-bold mb-3">Activity</h2>
            {notifications.map(n => (
              <div
                key={n.id}
                className={`flex items-center gap-3 p-4 rounded-2xl mb-3 ${n.read ? 'bg-zinc-900' : 'bg-violet-900/20 border border-violet-800'}`}
              >
                {n.profiles?.avatar_url ? (
                  <img src={n.profiles.avatar_url} alt="avatar" className="w-12 h-12 rounded-full object-cover shrink-0" />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-violet-600 flex items-center justify-center text-lg font-bold shrink-0">
                    {n.profiles?.username?.[0]?.toUpperCase()}
                  </div>
                )}
                <div className="flex-1">
                  <p className="text-white text-sm">
                    <span className="font-semibold">{n.profiles?.username}</span>
                    {' '}{getNotificationText(n)}
                  </p>
                  <p className="text-zinc-500 text-xs mt-0.5">
                    {new Date(n.created_at).toLocaleDateString()}
                  </p>
                </div>
                {!n.read && <div className="w-2 h-2 rounded-full bg-violet-500 shrink-0" />}
              </div>
            ))}

            {hasMore && (
              <button
                onClick={loadMore}
                className="w-full py-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 rounded-2xl text-sm transition"
              >
                Load more
              </button>
            )}
          </div>
        )}

        {!loading && requests.length === 0 && notifications.length === 0 && (
          <p className="text-zinc-500 text-center py-8">No notifications yet</p>
        )}
      </div>
    </div>
  )
}