'use client'
export const dynamic = 'force-dynamic'
import { useEffect, useState, useRef, useCallback } from 'react'
import { getSupabase } from '../../lib/supabase'

export default function ReelsPage() {
  const [reels, setReels] = useState<any[]>([])
  const [ytReels, setYtReels] = useState<any[]>([])
  const [user, setUser] = useState<any>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [activeTab, setActiveTab] = useState<'nova' | 'discover'>('nova')
  const [ytPage, setYtPage] = useState(0)
  const [ytIndex, setYtIndex] = useState(0)
  const [loadingYt, setLoadingYt] = useState(false)

  useEffect(() => {
    const init = async () => {
      const supabase = getSupabase()
      const { data } = await supabase.auth.getUser()
      if (!data.user) { window.location.href = '/'; return }
      setUser(data.user)
      const { data: profile } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', data.user.id)
        .maybeSingle()
      if (profile) setIsAdmin(profile.is_admin ?? false)
      fetchReels()
      fetchYouTubeReels(0)
    }
    init()
  }, [])

  const fetchReels = async () => {
    const supabase = getSupabase()
    const { data } = await supabase
      .from('reels')
      .select('*, profiles(username, avatar_url)')
      .eq('is_disabled', false)
      .order('created_at', { ascending: false })
    if (data) setReels(data)
  }

  const fetchYouTubeReels = async (page: number) => {
    setLoadingYt(true)
    try {
      const res = await fetch(`/api/youtube?page=${page}`)
      const data = await res.json()
      if (data.items) {
        setYtReels(data.items)
        setYtIndex(0)
      }
    } catch (err) {
      console.error('YouTube fetch error:', err)
    }
    setLoadingYt(false)
  }

  const nextYtVideo = () => {
    if (ytIndex < ytReels.length - 1) {
      setYtIndex(i => i + 1)
    } else {
      const next = ytPage + 1
      setYtPage(next)
      fetchYouTubeReels(next)
    }
  }

  const prevYtVideo = () => {
    if (ytIndex > 0) setYtIndex(i => i - 1)
  }

  const currentVideo = ytReels[ytIndex]

  return (
    <div className="h-screen bg-black text-white flex flex-col">
      <nav className="bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex justify-between items-center shrink-0">
        <button onClick={() => window.location.href = '/feed'} className="text-zinc-400 hover:text-white">← Feed</button>
        <h1 className="text-xl font-bold text-violet-400">Reels</h1>
        <button onClick={() => window.location.href = '/upload'} className="text-violet-400 hover:text-violet-300">+ New</button>
      </nav>

      <div className="flex border-b border-zinc-800 shrink-0">
        <button
          onClick={() => setActiveTab('nova')}
          className={`flex-1 py-3 text-sm font-semibold transition ${activeTab === 'nova' ? 'text-white border-b-2 border-violet-500' : 'text-zinc-500'}`}
        >
          Nova Feed
        </button>
        <button
          onClick={() => setActiveTab('discover')}
          className={`flex-1 py-3 text-sm font-semibold transition ${activeTab === 'discover' ? 'text-white border-b-2 border-violet-500' : 'text-zinc-500'}`}
        >
          Discover
        </button>
      </div>

      {activeTab === 'nova' && (
        <div className="flex-1 overflow-y-scroll snap-y snap-mandatory scrollbar-hide">
          {reels.length === 0 && (
            <div className="h-full flex items-center justify-center">
              <p className="text-zinc-500">No reels yet. Upload one!</p>
            </div>
          )}
          {reels.map(reel => (
            <ReelCard
              key={reel.id}
              reel={reel}
              userId={user?.id}
              isAdmin={isAdmin}
              onDeleted={() => setReels(prev => prev.filter(r => r.id !== reel.id))}
            />
          ))}
        </div>
      )}

      {activeTab === 'discover' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {loadingYt && (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-zinc-500">Loading...</p>
            </div>
          )}

          {!loadingYt && currentVideo && (
            <div className="flex-1 flex flex-col relative bg-black">
              <iframe
                key={currentVideo.id}
                className="w-full flex-1"
                src={`https://www.youtube.com/embed/${currentVideo.id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
              <div className="bg-zinc-900 px-4 py-3 flex items-center justify-between shrink-0">
                <div className="flex-1 min-w-0 mr-4">
                  <p className="text-white font-semibold text-sm truncate">{currentVideo.snippet?.title}</p>
                  <p className="text-zinc-400 text-xs">{currentVideo.snippet?.channelTitle}</p>
                </div>
                <div className="flex gap-3 items-center shrink-0">
                  <button
                    onClick={prevYtVideo}
                    disabled={ytIndex === 0}
                    className="text-zinc-400 hover:text-white disabled:opacity-30 text-2xl"
                  >
                    ↑
                  </button>
                  <span className="text-zinc-500 text-xs">{ytIndex + 1}/{ytReels.length}</span>
                  <button
                    onClick={nextYtVideo}
                    className="text-zinc-400 hover:text-white text-2xl"
                  >
                    ↓
                  </button>
                  <button
                    onClick={() => fetchYouTubeReels(ytPage + 1)}
                    className="text-violet-400 hover:text-violet-300 text-xs px-2 py-1 border border-violet-700 rounded-lg"
                  >
                    Refresh
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function ReelCard({ reel, userId, isAdmin, onDeleted }: {
  reel: any
  userId: string
  isAdmin: boolean
  onDeleted: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [showOptions, setShowOptions] = useState(false)
  const [isVertical, setIsVertical] = useState(true)
  const canModify = reel.user_id === userId || isAdmin

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) videoRef.current?.play()
          else videoRef.current?.pause()
        })
      },
      { threshold: 0.7 }
    )
    if (videoRef.current) observer.observe(videoRef.current)
    return () => observer.disconnect()
  }, [])

  const handleMetadata = () => {
    const v = videoRef.current
    if (!v) return
    setIsVertical(v.videoHeight >= v.videoWidth)
  }

  const deleteReel = async () => {
    if (!confirm('Delete this reel?')) return
    const res = await fetch('/api/reels/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reelId: reel.id, userId, isAdmin }),
    })
    const result = await res.json()
    if (result.success) onDeleted()
  }

  return (
    <div
      className="snap-start snap-always shrink-0 relative bg-black flex items-center justify-center"
      style={{ height: 'calc(100vh - 112px)', scrollSnapAlign: 'start', scrollSnapStop: 'always' }}
    >
      <video
        ref={videoRef}
        src={reel.video_url}
        onLoadedMetadata={handleMetadata}
        className={isVertical ? 'h-full w-auto max-w-full object-contain' : 'w-full h-auto max-h-full object-contain'}
        loop
        playsInline
        muted
      />
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
        <div className="flex items-center gap-2 mb-1">
          {reel.profiles?.avatar_url ? (
            <img src={reel.profiles.avatar_url} alt="avatar" className="w-7 h-7 rounded-full object-cover" />
          ) : (
            <div className="w-7 h-7 rounded-full bg-violet-600 flex items-center justify-center text-xs font-bold">
              {reel.profiles?.username?.[0]?.toUpperCase()}
            </div>
          )}
          <p className="font-semibold text-white text-sm">@{reel.profiles?.username}</p>
        </div>
        {reel.caption && <p className="text-zinc-300 text-sm">{reel.caption}</p>}
      </div>
      {canModify && (
        <div className="absolute top-4 right-4">
          <button onClick={() => setShowOptions(!showOptions)} className="bg-black/50 text-white px-3 py-1 rounded-full text-lg">···</button>
          {showOptions && (
            <div className="absolute right-0 top-8 bg-zinc-800 rounded-xl shadow-lg z-10 overflow-hidden min-w-36">
              <button onClick={() => { deleteReel(); setShowOptions(false) }} className="w-full text-left px-4 py-3 text-sm hover:bg-zinc-700 text-red-400">
                🗑️ Delete Reel
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}