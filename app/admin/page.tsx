'use client'
export const dynamic = 'force-dynamic'
import { useEffect, useState } from 'react'
import { getSupabase } from '../../lib/supabase'

export default function AdminPage() {
  const [user, setUser] = useState<any>(null)
  const [activeTab, setActiveTab] = useState<'posts' | 'reels'>('posts')
  const [posts, setPosts] = useState<any[]>([])
  const [reels, setReels] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const init = async () => {
      const supabase = getSupabase()
      const { data } = await supabase.auth.getUser()
      if (!data.user) { window.location.href = '/'; return }

      const { data: profile } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', data.user.id)
        .single()

      if (!profile?.is_admin) { window.location.href = '/feed'; return }

      setUser(data.user)
      fetchAll()
    }
    init()
  }, [])

  const fetchAll = async () => {
    setLoading(true)
    const supabase = getSupabase()

    const [postsRes, reelsRes] = await Promise.all([
      supabase
        .from('posts')
        .select('*, profiles(username)')
        .order('created_at', { ascending: false }),
      supabase
        .from('reels')
        .select('*, profiles(username)')
        .order('created_at', { ascending: false }),
    ])

    if (postsRes.data) setPosts(postsRes.data)
    if (reelsRes.data) setReels(reelsRes.data)
    setLoading(false)
  }

  const toggleDisable = async (type: 'posts' | 'reels', id: string, current: boolean) => {
    const res = await fetch('/api/admin/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, id, disabled: !current, userId: user.id }),
    })
    const result = await res.json()
    if (result.success) {
      if (type === 'posts') {
        setPosts(prev => prev.map(p => p.id === id ? { ...p, is_disabled: !current } : p))
      } else {
        setReels(prev => prev.map(r => r.id === id ? { ...r, is_disabled: !current } : r))
      }
    }
  }

  const deleteItem = async (type: 'posts' | 'reels', id: string) => {
    if (!confirm(`Delete this ${type === 'posts' ? 'post' : 'reel'} permanently?`)) return
    const res = await fetch('/api/admin/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, id, userId: user.id }),
    })
    const result = await res.json()
    if (result.success) {
      if (type === 'posts') setPosts(prev => prev.filter(p => p.id !== id))
      else setReels(prev => prev.filter(r => r.id !== id))
    }
  }

  const items = activeTab === 'posts' ? posts : reels

  return (
    <div className="min-h-screen bg-black text-white">
      <nav className="fixed top-0 w-full bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex justify-between items-center z-50">
        <button onClick={() => window.location.href = '/feed'} className="text-zinc-400 hover:text-white">← Feed</button>
        <h1 className="text-xl font-bold text-red-400">Admin Panel</h1>
        <div className="w-8" />
      </nav>

      <div className="max-w-2xl mx-auto pt-24 pb-8 px-4">
        <div className="flex border-b border-zinc-800 mb-6">
          {(['posts', 'reels'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 text-sm font-semibold capitalize transition ${activeTab === tab ? 'text-white border-b-2 border-red-500' : 'text-zinc-500'}`}
            >
              {tab} ({tab === 'posts' ? posts.length : reels.length})
            </button>
          ))}
        </div>

        {loading && <p className="text-zinc-500 text-center py-8">Loading...</p>}

        {!loading && items.length === 0 && (
          <p className="text-zinc-500 text-center py-8">No {activeTab} found</p>
        )}

        {!loading && items.map(item => (
          <div key={item.id} className={`bg-zinc-900 rounded-2xl mb-4 overflow-hidden ${item.is_disabled ? 'opacity-50' : ''}`}>
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-violet-600 flex items-center justify-center text-sm font-bold">
                  {item.profiles?.username?.[0]?.toUpperCase()}
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">{item.profiles?.username}</p>
                  <p className="text-zinc-500 text-xs">{new Date(item.created_at).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => toggleDisable(activeTab, item.id, item.is_disabled)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${item.is_disabled ? 'bg-green-600 hover:bg-green-700' : 'bg-yellow-600 hover:bg-yellow-700'}`}
                >
                  {item.is_disabled ? 'Enable' : 'Disable'}
                </button>
                <button
                  onClick={() => deleteItem(activeTab, item.id)}
                  className="px-3 py-1 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-700 transition"
                >
                  Delete
                </button>
              </div>
            </div>

            {activeTab === 'posts' && (
              <>
                {item.media_type === 'image' ? (
                  <img src={item.media_url} alt="post" className="w-full max-h-64 object-cover" />
                ) : (
                  <video src={item.media_url} controls className="w-full max-h-64" />
                )}
                {item.caption && <p className="px-4 py-2 text-zinc-400 text-sm">{item.caption}</p>}
              </>
            )}

            {activeTab === 'reels' && (
              <>
                <video src={item.video_url} controls className="w-full max-h-64" />
                {item.caption && <p className="px-4 py-2 text-zinc-400 text-sm">{item.caption}</p>}
              </>
            )}

            {item.is_disabled && (
              <div className="px-4 py-2 bg-yellow-900/30 border-t border-yellow-800">
                <p className="text-yellow-400 text-xs">⚠️ This content is currently disabled and hidden from users</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}