'use client'
export const dynamic = 'force-dynamic'
import { useState } from 'react'
import { getSupabase } from '../../lib/supabase'

export default function UploadPage() {
  const [files, setFiles] = useState<File[]>([])
  const [caption, setCaption] = useState('')
  const [isReel, setIsReel] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [previews, setPreviews] = useState<string[]>([])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? [])
    if (!selected.length) return
    setError('')

    const hasVideo = selected.some(f => f.type.startsWith('video/'))
    const hasMultiple = selected.length > 1

    if (hasVideo && hasMultiple) {
      setError('Videos must be uploaded one at a time')
      return
    }
    if (hasMultiple && selected.length > 8) {
      setError('Maximum 8 photos per post')
      return
    }

    if (hasVideo) {
      const video = document.createElement('video')
      video.preload = 'metadata'
      video.onloadedmetadata = () => {
        window.URL.revokeObjectURL(video.src)
        if (video.duration > 15) {
          setError('Videos must be 15 seconds or less')
          setFiles([])
          setPreviews([])
          return
        }
        setFiles(selected)
        setPreviews(selected.map(f => URL.createObjectURL(f)))
        setIsReel(true)
      }
      video.src = URL.createObjectURL(selected[0])
      return
    }

    setFiles(selected)
    setPreviews(selected.map(f => URL.createObjectURL(f)))
    setIsReel(false)
  }

  const handleUpload = async () => {
    if (!files.length) { setError('Please select a file'); return }
    setUploading(true)
    setError('')
    setMessage('')

    const supabase = getSupabase()
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) { window.location.href = '/'; return }

    try {
      const isVideo = files[0].type.startsWith('video/')

      if (isVideo) {
        setUploadStatus('Uploading video...')
        const file = files[0]
        const fileKey = `${userData.user.id}/${Date.now()}-${file.name}`

        const { error: bufferError } = await supabase.storage
          .from('nova-elite-buffer')
          .upload(fileKey, file, {
            contentType: file.type,
            upsert: true,
          })

        if (bufferError) {
          setError('Upload failed: ' + bufferError.message)
          setUploading(false)
          return
        }

        setUploadStatus('Processing video...')

        const res = await fetch('/api/upload/video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: userData.user.id,
            caption,
            isReel,
            fileKey,
          }),
        })

        const result = await res.json()
        if (result.error) {
          setError('Processing failed: ' + result.error)
          setUploading(false)
          return
        }

      } else {
        setUploadStatus(`Uploading ${files.length > 1 ? 'photos' : 'photo'}...`)
        const mediaUrls: string[] = []

        for (let i = 0; i < files.length; i++) {
          const file = files[i]
          setUploadStatus(`Uploading photo ${i + 1} of ${files.length}...`)

          const presignRes = await fetch('/api/upload/presign', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fileName: file.name,
              fileType: file.type,
              userId: userData.user.id,
            }),
          })

          const { signedUrl, key, error: presignError } = await presignRes.json()
          if (presignError) {
            setError('Failed to get upload URL: ' + presignError)
            setUploading(false)
            return
          }

          const uploadRes = await fetch(signedUrl, {
            method: 'PUT',
            body: file,
            headers: { 'Content-Type': file.type },
          })

          if (!uploadRes.ok) {
            const errText = await uploadRes.text()
            console.error('Upload failed:', errText)
            setError(`Photo ${i + 1} upload failed: ${uploadRes.status}`)
            setUploading(false)
            return
          }

          mediaUrls.push(`${process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT}/${key}`)
        }

        setUploadStatus('Saving post...')

        const saveRes = await fetch('/api/upload/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: userData.user.id,
            mediaUrl: mediaUrls[0],
            mediaUrls,
            mediaType: 'image',
            caption,
            isReel: false,
          }),
        })

        const saveResult = await saveRes.json()
        if (saveResult.error) {
          setError(saveResult.error)
          setUploading(false)
          return
        }
      }

      setMessage('Upload successful! Redirecting...')
      setUploading(false)
      await new Promise(r => setTimeout(r, 1500))
      window.location.href = isReel ? '/reels' : '/feed'
    } catch (err: any) {
      setError('Upload failed: ' + err.message)
      setUploading(false)
    }
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <nav className="fixed top-0 w-full bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex items-center gap-4 z-50">
        <button onClick={() => window.history.back()} className="text-zinc-400 hover:text-white">← Back</button>
        <h1 className="text-xl font-bold text-violet-400">New Post</h1>
      </nav>

      <div className="max-w-xl mx-auto pt-24 pb-8 px-4">
        {error && <p className="text-red-500 text-sm mb-4 text-center">{error}</p>}
        {message && <p className="text-green-500 text-sm mb-4 text-center">{message}</p>}

        <div
          className="border-2 border-dashed border-zinc-700 rounded-2xl p-8 text-center mb-6 cursor-pointer hover:border-violet-500 transition"
          onClick={() => document.getElementById('fileInput')?.click()}
        >
          {previews.length > 0 ? (
            files[0]?.type.startsWith('video/') ? (
              <video src={previews[0]} controls className="w-full rounded-lg" />
            ) : previews.length === 1 ? (
              <img src={previews[0]} alt="preview" className="w-full rounded-lg object-cover" />
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {previews.map((p, i) => (
                  <div key={i} className="relative aspect-square">
                    <img src={p} alt={`preview ${i + 1}`} className="w-full h-full object-cover rounded-lg" />
                    {i === 0 && (
                      <span className="absolute top-1 right-1 bg-violet-600 text-white text-xs px-1 rounded">
                        {previews.length} photos
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )
          ) : (
            <div>
              <p className="text-zinc-400 text-lg mb-2">Click to select photo or video</p>
              <p className="text-zinc-600 text-sm">Up to 8 photos or 1 video (max 15 seconds)</p>
            </div>
          )}
          <input
            id="fileInput"
            type="file"
            accept="image/*,video/*"
            multiple
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {files.length > 0 && !isReel && (
          <div className="mb-4">
            <button
              onClick={() => document.getElementById('fileInput')?.click()}
              className="w-full py-2 rounded-lg text-sm bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
            >
              + Add more photos ({files.length}/8)
            </button>
          </div>
        )}

        {files.length > 0 && files[0].type.startsWith('video/') && (
          <div className="flex gap-3 mb-4">
            <button
              onClick={() => setIsReel(false)}
              className={`flex-1 py-2 rounded-lg font-semibold transition ${!isReel ? 'bg-violet-600' : 'bg-zinc-800 text-zinc-400'}`}
            >
              Post
            </button>
            <button
              onClick={() => setIsReel(true)}
              className={`flex-1 py-2 rounded-lg font-semibold transition ${isReel ? 'bg-violet-600' : 'bg-zinc-800 text-zinc-400'}`}
            >
              Reel
            </button>
          </div>
        )}

        <textarea
          className="w-full bg-zinc-800 text-white rounded-lg px-4 py-3 mb-6 outline-none resize-none h-24"
          placeholder="Write a caption..."
          value={caption}
          onChange={e => setCaption(e.target.value)}
        />

        <button
          onClick={handleUpload}
          disabled={uploading}
          className="w-full bg-violet-600 hover:bg-violet-700 disabled:bg-zinc-700 text-white font-semibold py-3 rounded-lg transition"
        >
          {uploading ? uploadStatus || 'Uploading...' : 'Share'}
        </button>
      </div>
    </div>
  )
}