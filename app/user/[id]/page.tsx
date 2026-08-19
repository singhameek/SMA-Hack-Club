'use client'
export const dynamic = 'force-dynamic'
import { useEffect, useState, use } from 'react'
import { getSupabase } from '../../../lib/supabase'

export default function UserProfilePage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = use(paramsPromise)
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [posts, setPosts] = useState<any[]>([])
  const [reels, setReels] = useState<any[]>([])
  const [friendCount, setFriendCount] = useState(0)
  const [friendStatus, setFriendStatus] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'posts' | 'reels'>('posts')

  useEffect(() => {
    const init = async () => {
      const supabase = getSupabase()
      const { data } = await supabase.auth.getUser()
      if (!data.user) { window.location.href = '/'; return }
      setUser(data.user)
      if (data.user.id === params.id) { window.location.href = '/profile'; return }
      fetchProfile()
      fetchPosts()
      fetchReels()
      fetchFriendCount()
      fetchFriendStatus(data.user.id)
    }
    init()
  }, [params.id])

  const fetchProfile = async () => {
    const supabase = getSupabase()
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', params.id)
      .single()
    if (data) setProfile(data)
  }

  const fetchPosts = async () => {
    const supabase = getSupabase()
    const { data } = await supabase
      .from('posts')
      .select('*')
      .eq('user_id', params.id)
      .eq('is_disabled', false)
      .order('created_at', { ascending: false })
    if (data) setPosts(data)
  }

  const fetchReels = async () => {
    const supabase = getSupabase()
    const { data } = await supabase
      .from('reels')
      .select('*')
      .eq('user_id', params.id)
      .eq('is_disabled', false)
      .order('created_at', { ascending: false })
    if (data) setReels(data)
  }

  const fetchFriendCount = async () => {
    const supabase = getSupabase()
    const { count } = await supabase
      .from('friendships')
      .select('*', { count: 'exact', head: true })
      .or(`requester_id.eq.${params.id},receiver_id.eq.${params.id}`)
      .eq('status', 'accepted')
    setFriendCount(count ?? 0)
  }

  const fetchFriendStatus = async (userId: string) => {
    const supabase = getSupabase()
    const { data } = await supabase
      .from('friendships')
      .select('status, requester_id')
      .or(`and(requester_id.eq.${userId},receiver_id.eq.${params.id}),and(requester_id.eq.${params.id},receiver_id.eq.${userId})`)
      .maybeSingle()
    if (data) setFriendStatus(data.status)
    else setFriendStatus(null)
  }

const handleFriendAction = async () => {
  if (!friendStatus) {
    const res = await fetch('/api/friends/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requesterId: user.id,
        receiverId: params.id,
      }),
    })
    const result = await res.json()
    if (result.success) setFriendStatus('pending')
    else alert('Failed to send request: ' + result.error)
  } else if (friendStatus === 'accepted') {
    const supabase = getSupabase()
    await supabase.from('friendships').delete()
      .or(`and(requester_id.eq.${user.id},receiver_id.eq.${params.id}),and(requester_id.eq.${params.id},receiver_id.eq.${user.id})`)
    setFriendStatus(null)
  }
}

  const startDM = async () => {
    const supabase = getSupabase()
    const { data: convo } = await supabase
      .from('conversations')
      .insert({ is_group: false })
      .select()
      .single()
    if (!convo) return
    await supabase.from('conversation_members').insert([
      { conversation_id: convo.id, user_id: user.id },
      { conversation_id: convo.id, user_id: params.id },
    ])
    window.location.href = `/messages/${convo.id}`
  }

  const getFriendButtonLabel = () => {
    if (!friendStatus) return '+ Add Friend'
    if (friendStatus === 'pending') return 'Pending...'
    if (friendStatus === 'accepted') return '✓ Friends'
    return '+ Add Friend'
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <nav className="fixed top-0 w-full bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex justify-between items-center z-50">
        <button onClick={() => window.history.back()} className="text-zinc-400 hover:text-white">← Back</button>
        <h1 className="text-xl font-bold text-violet-400">{profile?.username ?? 'Profile'}</h1>
        <div className="w-8" />
      </nav>

      <div className="max-w-xl mx-auto pt-24 pb-8">
        <div className="px-4 mb-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-20 h-20 rounded-full bg-violet-600 flex items-center justify-center text-3xl font-bold shrink-0">
              {profile?.username?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1">
              <h2 className="text-white text-xl font-bold">{profile?.username}</h2>
              {profile?.full_name && <p className="text-zinc-400 text-sm">{profile.full_name}</p>}
              {profile?.bio && <p className="text-zinc-300 text-sm mt-1">{profile.bio}</p>}
            </div>
          </div>

          <div className="flex gap-6 mb-4">
            <div className="text-center">
              <p className="text-white font-bold text-lg">{posts.length}</p>
              <p className="text-zinc-500 text-xs">Posts</p>
            </div>
            <div className="text-center">
              <p className="text-white font-bold text-lg">{reels.length}</p>
              <p className="text-zinc-500 text-xs">Reels</p>
            </div>
            <div className="text-center">
              <p className="text-white font-bold text-lg">{friendCount}</p>
              <p className="text-zinc-500 text-xs">Friends</p>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleFriendAction}
              className={`flex-1 font-semibold py-2 rounded-lg transition text-sm ${friendStatus === 'accepted' ? 'bg-zinc-700 hover:bg-zinc-600' : 'bg-violet-600 hover:bg-violet-700'} text-white`}
            >
              {getFriendButtonLabel()}
            </button>
            <button
              onClick={startDM}
              className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-semibold py-2 rounded-lg transition text-sm"
            >
              Message
            </button>
          </div>
        </div>

        <div className="flex border-b border-zinc-800 mb-4">
          <button
            onClick={() => setActiveTab('posts')}
            className={`flex-1 py-3 text-sm font-semibold transition ${activeTab === 'posts' ? 'text-white border-b-2 border-violet-500' : 'text-zinc-500'}`}
          >
            Posts
          </button>
          <button
            onClick={() => setActiveTab('reels')}
            className={`flex-1 py-3 text-sm font-semibold transition ${activeTab === 'reels' ? 'text-white border-b-2 border-violet-500' : 'text-zinc-500'}`}
          >
            Reels
          </button>
        </div>

        {activeTab === 'posts' && (
          <div className="grid grid-cols-3 gap-1 px-1">
            {posts.length === 0 && (
              <p className="text-zinc-500 text-sm col-span-3 text-center py-8">No posts yet</p>
            )}
            {posts.map(post => (
              <div key={post.id} className="aspect-square bg-zinc-900 overflow-hidden">
                {post.media_type === 'image' ? (
                  <img src={post.media_url} alt="post" className="w-full h-full object-cover" />
                ) : (
                  <video src={post.media_url} className="w-full h-full object-cover" />
                )}
              </div>
            ))}
          </div>
        )}

        {activeTab === 'reels' && (
          <div className="grid grid-cols-3 gap-1 px-1">
            {reels.length === 0 && (
              <p className="text-zinc-500 text-sm col-span-3 text-center py-8">No reels yet</p>
            )}
            {reels.map(reel => (
              <div key={reel.id} className="aspect-square bg-zinc-900 overflow-hidden relative">
                <video src={reel.video_url} className="w-full h-full object-cover" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-white text-2xl">▶</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}