'use client'
export const dynamic = 'force-dynamic'
import { useEffect, useState } from 'react'
import { getSupabase } from '../../lib/supabase'

export default function SearchPage() {
  const [user, setUser] = useState<any>(null)
  const [query, setQuery] = useState('')
  const [activeTab, setActiveTab] = useState<'accounts' | 'posts' | 'reels'>('accounts')
  const [accounts, setAccounts] = useState<any[]>([])
  const [posts, setPosts] = useState<any[]>([])
  const [reels, setReels] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const init = async () => {
      const supabase = getSupabase()
      const { data } = await supabase.auth.getUser()
      if (!data.user) { window.location.href = '/'; return }
      setUser(data.user)
    }
    init()
  }, [])

  useEffect(() => {
    if (!query.trim()) {
      setAccounts([])
      setPosts([])
      setReels([])
      return
    }
    const timer = setTimeout(() => search(), 400)
    return () => clearTimeout(timer)
  }, [query])

  const search = async () => {
    setLoading(true)
    const supabase = getSupabase()

    const [accountsRes, postsRes, reelsRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .ilike('username', `%${query}%`)
        .limit(20),
      supabase
        .from('posts')
        .select('*, profiles(username)')
        .ilike('caption', `%${query}%`)
        .eq('is_disabled', false)
        .limit(20),
      supabase
        .from('reels')
        .select('*, profiles(username)')
        .ilike('caption', `%${query}%`)
        .eq('is_disabled', false)
        .limit(20),
    ])

    if (accountsRes.data) setAccounts(accountsRes.data)
    if (postsRes.data) setPosts(postsRes.data)
    if (reelsRes.data) setReels(reelsRes.data)
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <nav className="fixed top-0 w-full bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex justify-between items-center z-50">
        <button onClick={() => window.location.href = '/feed'} className="text-zinc-400 hover:text-white">← Feed</button>
        <h1 className="text-xl font-bold text-violet-400">Search</h1>
        <div className="w-8" />
      </nav>

      <div className="max-w-xl mx-auto pt-24 pb-8 px-4">
        <input
          className="w-full bg-zinc-800 text-white rounded-xl px-4 py-3 outline-none mb-4 text-sm"
          placeholder="Search accounts, posts, reels..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          autoFocus
        />

        <div className="flex border-b border-zinc-800 mb-4">
          {(['accounts', 'posts', 'reels'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 text-sm font-semibold capitalize transition ${activeTab === tab ? 'text-white border-b-2 border-violet-500' : 'text-zinc-500'}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {loading && <p className="text-zinc-500 text-center py-8">Searching...</p>}

        {!loading && !query && (
          <p className="text-zinc-500 text-center py-8">Start typing to search</p>
        )}

        {!loading && query && activeTab === 'accounts' && (
          <div>
            {accounts.length === 0 && <p className="text-zinc-500 text-center py-8">No accounts found</p>}
            {accounts.map(account => (
              <div
                key={account.id}
                onClick={() => window.location.href = account.id === user?.id ? '/profile' : `/user/${account.id}`}
                className="flex items-center gap-3 p-4 bg-zinc-900 rounded-2xl mb-3 cursor-pointer hover:bg-zinc-800 transition"
              >
                <div className="w-12 h-12 rounded-full bg-violet-600 flex items-center justify-center text-lg font-bold shrink-0">
                  {account.username?.[0]?.toUpperCase()}
                </div>
                <div>
                  <p className="text-white font-semibold">{account.username}</p>
                  {account.full_name && <p className="text-zinc-400 text-sm">{account.full_name}</p>}
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && query && activeTab === 'posts' && (
          <div>
            {posts.length === 0 && <p className="text-zinc-500 text-center py-8">No posts found</p>}
            <div className="grid grid-cols-3 gap-1">
              {posts.map(post => (
                <div
                  key={post.id}
                  className="aspect-square bg-zinc-900 overflow-hidden cursor-pointer hover:opacity-80 transition"
                  onClick={() => window.location.href = `/feed`}
                >
                  {post.media_type === 'image' ? (
                    <img src={post.media_url} alt="post" className="w-full h-full object-cover" />
                  ) : (
                    <video src={post.media_url} className="w-full h-full object-cover" />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && query && activeTab === 'reels' && (
          <div>
            {reels.length === 0 && <p className="text-zinc-500 text-center py-8">No reels found</p>}
            <div className="grid grid-cols-3 gap-1">
              {reels.map(reel => (
                <div
                  key={reel.id}
                  className="aspect-square bg-zinc-900 overflow-hidden cursor-pointer hover:opacity-80 transition relative"
                  onClick={() => window.location.href = `/reels`}
                >
                  <video src={reel.video_url} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-white text-2xl">▶</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}