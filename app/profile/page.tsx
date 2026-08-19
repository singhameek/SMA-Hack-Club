'use client'
export const dynamic = 'force-dynamic'
import { useEffect, useState, useRef } from 'react'
import { getSupabase } from '../../lib/supabase'

const PAGE_SIZE = 12

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [posts, setPosts] = useState<any[]>([])
  const [reels, setReels] = useState<any[]>([])
  const [friends, setFriends] = useState<any[]>([])
  const [activeTab, setActiveTab] = useState<'posts' | 'reels' | 'friends'>('posts')
  const [postPage, setPostPage] = useState(0)
  const [reelPage, setReelPage] = useState(0)
  const [hasMorePosts, setHasMorePosts] = useState(false)
  const [hasMoreReels, setHasMoreReels] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const avatarInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
  let channel: any = null

  const init = async () => {
    const supabase = getSupabase()
    const { data } = await supabase.auth.getUser()
    if (!data.user) { window.location.href = '/'; return }
    setUser(data.user)
    fetchProfile(data.user.id)
    fetchPosts(data.user.id, 0)
    fetchReels(data.user.id, 0)
    fetchFriends(data.user.id)

    channel = supabase
      .channel('friendships-profile')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'friendships',
      }, () => {
        fetchFriends(data.user.id)
      })
      .subscribe()

    window.addEventListener('focus', () => fetchFriends(data.user.id))
  }

  init()

  return () => {
    if (channel) getSupabase().removeChannel(channel)
    window.removeEventListener('focus', () => {})
  }
}, [])

  const fetchProfile = async (userId: string) => {
    const supabase = getSupabase()
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    if (data) setProfile(data)
  }

  const fetchPosts = async (userId: string, pageNum: number) => {
    const supabase = getSupabase()
    const from = pageNum * PAGE_SIZE
    const to = from + PAGE_SIZE - 1
    const { data } = await supabase
      .from('posts')
      .select('*')
      .eq('user_id', userId)
      .eq('is_disabled', false)
      .order('created_at', { ascending: false })
      .range(from, to)
    if (data) {
      setPosts(prev => pageNum === 0 ? data : [...prev, ...data])
      setHasMorePosts(data.length === PAGE_SIZE)
    }
  }

  const fetchReels = async (userId: string, pageNum: number) => {
    const supabase = getSupabase()
    const from = pageNum * PAGE_SIZE
    const to = from + PAGE_SIZE - 1
    const { data } = await supabase
      .from('reels')
      .select('*')
      .eq('user_id', userId)
      .eq('is_disabled', false)
      .order('created_at', { ascending: false })
      .range(from, to)
    if (data) {
      setReels(prev => pageNum === 0 ? data : [...prev, ...data])
      setHasMoreReels(data.length === PAGE_SIZE)
    }
  }

  const fetchFriends = async (userId: string) => {
    try {
      const res = await fetch(`/api/friends/list?userId=${userId}`)
      const data = await res.json()
      if (data.friends) setFriends(data.friends)
    } catch (err) {
      console.error('Failed to fetch friends:', err)
    }
  }

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return
    setUploadingAvatar(true)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('userId', user.id)
    const res = await fetch('/api/upload/avatar', { method: 'POST', body: formData })
    const result = await res.json()
    if (result.avatarUrl) setProfile((prev: any) => ({ ...prev, avatar_url: result.avatarUrl }))
    setUploadingAvatar(false)
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <nav className="fixed top-0 w-full bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex justify-between items-center z-50">
        <button onClick={() => window.location.href = '/feed'} className="text-zinc-400 hover:text-white">← Feed</button>
        <h1 className="text-xl font-bold text-violet-400">Profile</h1>
        <button onClick={() => window.location.href = '/settings'} className="text-zinc-400 hover:text-white">⚙️</button>
      </nav>

      <div className="max-w-xl mx-auto pt-24 pb-8">
        <div className="px-4 mb-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="relative cursor-pointer" onClick={() => avatarInputRef.current?.click()}>
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="avatar" className="w-20 h-20 rounded-full object-cover" />
              ) : (
                <div className="w-20 h-20 rounded-full bg-violet-600 flex items-center justify-center text-3xl font-bold">
                  {profile?.username?.[0]?.toUpperCase()}
                </div>
              )}
              <div className="absolute bottom-0 right-0 w-6 h-6 bg-zinc-800 rounded-full flex items-center justify-center text-xs border border-zinc-700">
                {uploadingAvatar ? '...' : '📷'}
              </div>
              <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </div>
            <div className="flex-1">
              <h2 className="text-white text-xl font-bold">{profile?.username}</h2>
              {profile?.full_name && <p className="text-zinc-400 text-sm">{profile.full_name}</p>}
              {profile?.bio && <p className="text-zinc-300 text-sm mt-1">{profile.bio}</p>}
            </div>
          </div>

          <div className="flex gap-6 mb-4">
            <div className="text-center cursor-pointer" onClick={() => setActiveTab('posts')}>
              <p className="text-white font-bold text-lg">{posts.length}</p>
              <p className="text-zinc-500 text-xs">Posts</p>
            </div>
            <div className="text-center cursor-pointer" onClick={() => setActiveTab('reels')}>
              <p className="text-white font-bold text-lg">{reels.length}</p>
              <p className="text-zinc-500 text-xs">Reels</p>
            </div>
            <div
  className="text-center cursor-pointer"
  onClick={() => {
    setActiveTab('friends')
    if (user) fetchFriends(user.id)
  }}
>
  <p className="text-white font-bold text-lg">{friends.length}</p>
  <p className="text-zinc-500 text-xs">Friends</p>
</div>
          </div>

          <button
            onClick={() => window.location.href = '/settings'}
            className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-semibold py-2 rounded-lg transition text-sm"
          >
            Edit Profile
          </button>
        </div>

        <div className="flex border-b border-zinc-800 mb-4">
          {(['posts', 'reels', 'friends'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 text-sm font-semibold capitalize transition ${activeTab === tab ? 'text-white border-b-2 border-violet-500' : 'text-zinc-500'}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'posts' && (
          <div className="px-1">
            <div className="grid grid-cols-3 gap-1">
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
            {hasMorePosts && (
              <button
                onClick={() => { const next = postPage + 1; setPostPage(next); fetchPosts(user.id, next) }}
                className="w-full py-3 mt-4 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 rounded-2xl text-sm transition"
              >
                Load more posts
              </button>
            )}
          </div>
        )}

        {activeTab === 'reels' && (
          <div className="px-1">
            <div className="grid grid-cols-3 gap-1">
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
            {hasMoreReels && (
              <button
                onClick={() => { const next = reelPage + 1; setReelPage(next); fetchReels(user.id, next) }}
                className="w-full py-3 mt-4 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 rounded-2xl text-sm transition"
              >
                Load more reels
              </button>
            )}
          </div>
        )}

        {activeTab === 'friends' && (
          <div className="px-4">
            {friends.length === 0 && (
              <p className="text-zinc-500 text-sm text-center py-8">No friends yet</p>
            )}
            {friends.map(friend => (
              <div
                key={friend.id}
                onClick={() => window.location.href = `/user/${friend.id}`}
                className="flex items-center gap-3 p-4 bg-zinc-900 rounded-2xl mb-3 cursor-pointer hover:bg-zinc-800 transition"
              >
                {friend.avatar_url ? (
                  <img src={friend.avatar_url} alt="avatar" className="w-12 h-12 rounded-full object-cover shrink-0" />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-violet-600 flex items-center justify-center text-lg font-bold shrink-0">
                    {friend.username?.[0]?.toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-white font-semibold">{friend.username}</p>
                  {friend.bio && <p className="text-zinc-400 text-sm truncate max-w-xs">{friend.bio}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}