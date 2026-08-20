'use client'
export const dynamic = 'force-dynamic'
import { useEffect, useState } from 'react'
import { getSupabase } from '../../lib/supabase'

const PAGE_SIZE = 10

export default function FeedPage() {
  const [posts, setPosts] = useState<any[]>([])
  const [user, setUser] = useState<any>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [unreadCount, setUnreadCount] = useState(0)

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
        .single()
      if (profile) setIsAdmin(profile.is_admin)
      fetchPosts(data.user.id, 0)
      fetchUnreadCount(data.user.id)
    }
    init()
  }, [])

  const fetchPosts = async (userId: string, pageNum: number) => {
    setLoading(true)
    const supabase = getSupabase()
    const from = pageNum * PAGE_SIZE
    const to = from + PAGE_SIZE - 1
    const { data } = await supabase
      .from('posts')
      .select('*, profiles(username, avatar_url)')
      .eq('is_disabled', false)
      .order('created_at', { ascending: false })
      .range(from, to)
    if (data) {
      setPosts(prev => pageNum === 0 ? data : [...prev, ...data])
      setHasMore(data.length === PAGE_SIZE)
    }
    setLoading(false)
  }

  const fetchUnreadCount = async (userId: string) => {
    const supabase = getSupabase()
    const { count } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('read', false)

    const { data: pendingRequests } = await supabase
      .from('friendships')
      .select('id')
      .eq('receiver_id', userId)
      .eq('status', 'pending')

    setUnreadCount((count ?? 0) + (pendingRequests?.length ?? 0))
  }

  const loadMore = () => {
    const nextPage = page + 1
    setPage(nextPage)
    fetchPosts(user.id, nextPage)
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <nav className="fixed top-0 w-full bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex justify-between items-center z-50">
        <h1 className="text-xl font-bold text-violet-400">Nova Elite</h1>
        <div className="flex gap-4 items-center">
          <button onClick={() => window.location.href = '/games'} className="text-zinc-400 hover:text-white text-sm">Games</button>
          <button onClick={() => window.location.href = '/reels'} className="text-zinc-400 hover:text-white text-sm">Reels</button>
          <button onClick={() => window.location.href = '/messages'} className="text-zinc-400 hover:text-white text-sm">Messages</button>
          <button onClick={() => window.location.href = '/search'} className="text-zinc-400 hover:text-white text-sm">Search</button>
          <button
            onClick={() => window.location.href = '/notifications'}
            className="text-zinc-400 hover:text-white relative"
          >
            🔔
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-4 h-4 rounded-full flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          {isAdmin && (
            <button onClick={() => window.location.href = '/admin'} className="text-red-400 hover:text-red-300 text-sm">Admin</button>
          )}
          <button onClick={() => window.location.href = '/profile'} className="text-zinc-400 hover:text-white text-sm">Profile</button>
        </div>
      </nav>

      <div className="max-w-xl mx-auto pt-24 pb-8 px-4">
        <button
          onClick={() => window.location.href = '/upload'}
          className="w-full bg-violet-600 hover:bg-violet-700 text-white font-semibold py-3 rounded-lg mb-6 transition"
        >
          + New Post
        </button>

        {posts.length === 0 && !loading && (
          <p className="text-zinc-500 text-center mt-12">No posts yet. Be the first to post!</p>
        )}

        {posts.map(post => (
          <PostCard
            key={post.id}
            post={post}
            userId={user?.id}
            isAdmin={isAdmin}
            onDeleted={() => setPosts(prev => prev.filter(p => p.id !== post.id))}
          />
        ))}

        {hasMore && (
          <button
            onClick={loadMore}
            className="w-full py-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 rounded-2xl text-sm transition mt-2"
          >
            Load more posts
          </button>
        )}

        {loading && <p className="text-zinc-500 text-center py-4">Loading...</p>}
      </div>
    </div>
  )
}

function PostCard({ post, userId, isAdmin, onDeleted }: {
  post: any
  userId: string
  isAdmin: boolean
  onDeleted: () => void
}) {
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)
  const [comments, setComments] = useState<any[]>([])
  const [showComments, setShowComments] = useState(false)
  const [newComment, setNewComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [editingCaption, setEditingCaption] = useState(false)
  const [caption, setCaption] = useState(post.caption ?? '')
  const [showOptions, setShowOptions] = useState(false)

  const isOwner = post.user_id === userId
  const canModify = isOwner || isAdmin

  useEffect(() => {
    const fetchLikes = async () => {
      const supabase = getSupabase()
      const { data } = await supabase.from('likes').select('*').eq('post_id', post.id)
      if (data) {
        setLikeCount(data.length)
        setLiked(data.some((l: any) => l.user_id === userId))
      }
    }
    const fetchComments = async () => {
      const supabase = getSupabase()
      const { data } = await supabase
        .from('comments')
        .select('*, profiles(username)')
        .eq('post_id', post.id)
        .order('created_at', { ascending: true })
      if (data) setComments(data)
    }
    fetchLikes()
    fetchComments()
  }, [post.id, userId])

  const toggleLike = async () => {
    const supabase = getSupabase()
    if (liked) {
      await supabase.from('likes').delete().eq('post_id', post.id).eq('user_id', userId)
      setLikeCount(c => c - 1)
    } else {
      await supabase.from('likes').insert({ post_id: post.id, user_id: userId })
      setLikeCount(c => c + 1)
    }
    setLiked(!liked)
  }

  const deletePost = async () => {
    if (!confirm('Delete this post?')) return
    const res = await fetch('/api/posts/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postId: post.id, userId, isAdmin }),
    })
    const result = await res.json()
    if (result.success) onDeleted()
    else alert('Failed to delete post')
  }

  const saveCaption = async () => {
    const res = await fetch('/api/posts/edit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postId: post.id, userId, caption, isAdmin }),
    })
    const result = await res.json()
    if (result.success) setEditingCaption(false)
    else alert('Failed to update caption')
  }

  const submitComment = async () => {
    if (!newComment.trim()) return
    setSubmitting(true)
    const supabase = getSupabase()
    const { data, error } = await supabase
      .from('comments')
      .insert({ post_id: post.id, user_id: userId, content: newComment.trim() })
      .select('*, profiles(username)')
      .single()
    if (!error && data) {
      setComments(prev => [...prev, data])
      setNewComment('')
    }
    setSubmitting(false)
  }

  const deleteComment = async (commentId: string, commentUserId: string) => {
    if (!confirm('Delete this comment?')) return
    const res = await fetch('/api/comments/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ commentId, userId, isAdmin }),
    })
    const result = await res.json()
    if (result.success) setComments(prev => prev.filter(c => c.id !== commentId))
    else alert('Failed to delete comment')
  }

  return (
    <div className="bg-zinc-900 rounded-2xl mb-6 overflow-hidden">
      <div className="flex items-center justify-between p-4">
        <div
          className="flex items-center gap-3 cursor-pointer"
          onClick={() => window.location.href = post.user_id === userId ? '/profile' : `/user/${post.user_id}`}
        >
          {post.profiles?.avatar_url ? (
            <img src={post.profiles.avatar_url} alt="avatar" className="w-9 h-9 rounded-full object-cover" />
          ) : (
            <div className="w-9 h-9 rounded-full bg-violet-600 flex items-center justify-center text-sm font-bold">
              {post.profiles?.username?.[0]?.toUpperCase()}
            </div>
          )}
          <span className="font-semibold text-sm">{post.profiles?.username}</span>
        </div>
        {canModify && (
          <div className="relative">
            <button onClick={() => setShowOptions(!showOptions)} className="text-zinc-400 hover:text-white px-2 text-lg">···</button>
            {showOptions && (
              <div className="absolute right-0 top-8 bg-zinc-800 rounded-xl shadow-lg z-10 overflow-hidden min-w-36">
                {isOwner && (
                  <button
                    onClick={() => { setEditingCaption(true); setShowOptions(false) }}
                    className="w-full text-left px-4 py-3 text-sm hover:bg-zinc-700 text-white"
                  >
                    ✏️ Edit Caption
                  </button>
                )}
                <button
                  onClick={() => { deletePost(); setShowOptions(false) }}
                  className="w-full text-left px-4 py-3 text-sm hover:bg-zinc-700 text-red-400"
                >
                  🗑️ Delete Post
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {post.media_urls && post.media_urls.length > 1 ? (
        <CarouselMedia urls={post.media_urls} />
      ) : post.media_type === 'image' ? (
        <div className="relative group">
          <img src={post.media_url} alt="post" className="w-full object-cover" />
          <button
            onClick={() => {
              const el = document.getElementById(`fullimg-${post.id}`)
              if (el) (el as any).style.display = 'flex'
            }}
            className="absolute top-2 right-2 bg-black/50 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition text-xs"
          >
            ⛶
          </button>
          <div
            id={`fullimg-${post.id}`}
            className="fixed inset-0 bg-black z-50 items-center justify-center hidden"
            onClick={() => {
              const el = document.getElementById(`fullimg-${post.id}`)
              if (el) el.style.display = 'none'
            }}
          >
            <button className="absolute top-4 right-4 text-white text-2xl z-10">✕</button>
            <img src={post.media_url} alt="fullscreen" className="max-w-full max-h-full object-contain" />
          </div>
        </div>
      ) : (
        <div className="relative bg-black flex items-center justify-center">
          <video
            src={post.media_url}
            controls
            className="max-h-96 w-full object-contain"
            onLoadedMetadata={e => {
              const v = e.currentTarget
              if (v.videoWidth > v.videoHeight) {
                v.className = 'w-full object-contain'
              } else {
                v.className = 'max-h-96 w-auto mx-auto object-contain'
              }
            }}
          />
        </div>
      )}

      <div className="px-4 pt-3">
        {editingCaption ? (
          <div className="flex gap-2 mb-2">
            <input
              className="flex-1 bg-zinc-800 text-white rounded-lg px-3 py-2 text-sm outline-none"
              value={caption}
              onChange={e => setCaption(e.target.value)}
            />
            <button onClick={saveCaption} className="bg-violet-600 hover:bg-violet-700 text-white text-sm px-3 py-2 rounded-lg">Save</button>
            <button onClick={() => setEditingCaption(false)} className="bg-zinc-700 hover:bg-zinc-600 text-white text-sm px-3 py-2 rounded-lg">Cancel</button>
          </div>
        ) : (
          caption && (
            <p className="text-zinc-300 mb-1 text-sm">
              <span className="font-semibold text-white mr-2">{post.profiles?.username}</span>
              {caption}
            </p>
          )
        )}
      </div>

      <div className="px-4 py-3 flex gap-4 items-center">
        <button
          onClick={toggleLike}
          className={`text-sm font-semibold transition ${liked ? 'text-violet-400' : 'text-zinc-400 hover:text-white'}`}
        >
          ♥ {likeCount}
        </button>
        <button
          onClick={() => setShowComments(!showComments)}
          className="text-zinc-400 hover:text-white text-sm"
        >
          💬 {comments.length}
        </button>
      </div>

      {showComments && (
        <div className="px-4 pb-4">
          <div className="space-y-2 mb-3 max-h-48 overflow-y-auto">
            {comments.length === 0 && <p className="text-zinc-500 text-sm">No comments yet</p>}
            {comments.map(comment => (
              <div key={comment.id} className="flex items-start justify-between gap-2">
                <p className="text-sm flex-1">
                  <span className="font-semibold text-white mr-2">{comment.profiles?.username}</span>
                  <span className="text-zinc-300">{comment.content}</span>
                </p>
                {(isAdmin || comment.user_id === userId) && (
                  <button
                    onClick={() => deleteComment(comment.id, comment.user_id)}
                    className="text-red-400 hover:text-red-300 text-xs shrink-0"
                  >
                    🗑️
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              className="flex-1 bg-zinc-800 text-white rounded-lg px-3 py-2 text-sm outline-none"
              placeholder="Add a comment..."
              value={newComment}
              onChange={e => setNewComment(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submitComment()}
            />
            <button
              onClick={submitComment}
              disabled={submitting}
              className="bg-violet-600 hover:bg-violet-700 disabled:bg-zinc-700 text-white text-sm px-3 py-2 rounded-lg transition"
            >
              Post
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function CarouselMedia({ urls }: { urls: string[] }) {
  const [current, setCurrent] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)

  return (
    <>
      <div className="relative group">
        <div className="overflow-hidden">
          <div
            className="flex transition-transform duration-300 ease-in-out"
            style={{ transform: `translateX(-${current * 100}%)` }}
          >
            {urls.map((url, i) => (
              <img
                key={i}
                src={url}
                alt={`photo ${i + 1}`}
                className="w-full object-cover shrink-0"
                style={{ minWidth: '100%' }}
              />
            ))}
          </div>
        </div>

        <button
          onClick={() => setFullscreen(true)}
          className="absolute top-2 right-2 bg-black/50 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition text-xs"
        >
          ⛶
        </button>

        {urls.length > 1 && (
          <>
            {current > 0 && (
              <button
                onClick={() => setCurrent(c => c - 1)}
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 text-white w-8 h-8 rounded-full flex items-center justify-center"
              >
                ‹
              </button>
            )}
            {current < urls.length - 1 && (
              <button
                onClick={() => setCurrent(c => c + 1)}
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 text-white w-8 h-8 rounded-full flex items-center justify-center"
              >
                ›
              </button>
            )}
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
              {urls.map((_, i) => (
                <div
                  key={i}
                  onClick={() => setCurrent(i)}
                  className={`w-1.5 h-1.5 rounded-full cursor-pointer transition ${i === current ? 'bg-white' : 'bg-white/50'}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {fullscreen && (
        <div
          className="fixed inset-0 bg-black z-50 flex items-center justify-center"
          onClick={() => setFullscreen(false)}
        >
          <button className="absolute top-4 right-4 text-white text-2xl z-10">✕</button>
          <img
            src={urls[current]}
            alt="fullscreen"
            className="max-w-full max-h-full object-contain"
          />
          {urls.length > 1 && (
            <>
              {current > 0 && (
                <button
                  onClick={e => { e.stopPropagation(); setCurrent(c => c - 1) }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/50 text-white w-10 h-10 rounded-full flex items-center justify-center text-xl"
                >
                  ‹
                </button>
              )}
              {current < urls.length - 1 && (
                <button
                  onClick={e => { e.stopPropagation(); setCurrent(c => c + 1) }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/50 text-white w-10 h-10 rounded-full flex items-center justify-center text-xl"
                >
                  ›
                </button>
              )}
            </>
          )}
        </div>
      )}
    </>
  )
}