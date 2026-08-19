'use client'
export const dynamic = 'force-dynamic'
import { useEffect, useState } from 'react'
import { getSupabase } from '../../lib/supabase'

export default function SettingsPage() {
  const [user, setUser] = useState<any>(null)
  const [username, setUsername] = useState('')
  const [fullName, setFullName] = useState('')
  const [bio, setBio] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [youtubeApiKey, setYoutubeApiKey] = useState('')
  const [privateAccount, setPrivateAccount] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const init = async () => {
      const supabase = getSupabase()
      const { data } = await supabase.auth.getUser()
      if (!data.user) { window.location.href = '/'; return }
      setUser(data.user)

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single()

      if (profile) {
        setUsername(profile.username ?? '')
        setFullName(profile.full_name ?? '')
        setBio(profile.bio ?? '')
      }

      const { data: settings } = await supabase
        .from('user_settings')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle()

      if (settings) {
        setYoutubeApiKey(settings.youtube_api_key ?? '')
        setPrivateAccount(settings.private_account ?? false)
      }
    }
    init()
  }, [])

  const saveProfile = async () => {
    setSaving(true)
    setError('')
    setMessage('')

    const res = await fetch('/api/settings/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: user.id,
        username,
        fullName,
        bio,
        privateAccount,
        youtubeApiKey,
      }),
    })

    const result = await res.json()
    if (result.error) setError(result.error)
    else setMessage('Profile saved successfully!')
    setSaving(false)
  }

  const changePassword = async () => {
    if (!newPassword) { setError('Please enter a new password'); return }
    if (newPassword !== confirmPassword) { setError('Passwords do not match'); return }
    if (newPassword.length < 6) { setError('Password must be at least 6 characters'); return }

    setSaving(true)
    setError('')
    setMessage('')

    const supabase = getSupabase()
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) setError(error.message)
    else {
      setMessage('Password changed successfully!')
      setNewPassword('')
      setConfirmPassword('')
    }
    setSaving(false)
  }

  const signOut = async () => {
    const supabase = getSupabase()
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <nav className="fixed top-0 w-full bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex justify-between items-center z-50">
        <button onClick={() => window.location.href = '/profile'} className="text-zinc-400 hover:text-white">← Profile</button>
        <h1 className="text-xl font-bold text-violet-400">Settings</h1>
        <div className="w-8" />
      </nav>

      <div className="max-w-xl mx-auto pt-24 pb-8 px-4">
        {error && <p className="text-red-500 text-sm mb-4 text-center">{error}</p>}
        {message && <p className="text-green-500 text-sm mb-4 text-center">{message}</p>}

        {/* Profile Settings */}
        <div className="bg-zinc-900 rounded-2xl p-6 mb-4">
          <h2 className="text-white font-bold text-lg mb-4">Profile</h2>

          <label className="text-zinc-400 text-sm mb-1 block">Username</label>
          <input
            className="w-full bg-zinc-800 text-white rounded-lg px-4 py-3 mb-3 outline-none text-sm"
            value={username}
            onChange={e => setUsername(e.target.value)}
            placeholder="Username"
          />

          <label className="text-zinc-400 text-sm mb-1 block">Full Name</label>
          <input
            className="w-full bg-zinc-800 text-white rounded-lg px-4 py-3 mb-3 outline-none text-sm"
            value={fullName}
            onChange={e => setFullName(e.target.value)}
            placeholder="Full name"
          />

          <label className="text-zinc-400 text-sm mb-1 block">Bio</label>
          <textarea
            className="w-full bg-zinc-800 text-white rounded-lg px-4 py-3 mb-3 outline-none resize-none h-20 text-sm"
            value={bio}
            onChange={e => setBio(e.target.value)}
            placeholder="Write something about yourself..."
          />

          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-white text-sm font-semibold">Private Account</p>
              <p className="text-zinc-500 text-xs">Only friends can see your posts</p>
            </div>
            <button
              onClick={() => setPrivateAccount(!privateAccount)}
              className={`w-12 h-6 rounded-full transition ${privateAccount ? 'bg-violet-600' : 'bg-zinc-700'}`}
            >
              <div className={`w-5 h-5 bg-white rounded-full transition-transform mx-0.5 ${privateAccount ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </div>

          <button
            onClick={saveProfile}
            disabled={saving}
            className="w-full bg-violet-600 hover:bg-violet-700 disabled:bg-zinc-700 text-white font-semibold py-3 rounded-lg transition text-sm"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>

        {/* YouTube API Key */}
        <div className="bg-zinc-900 rounded-2xl p-6 mb-4">
          <h2 className="text-white font-bold text-lg mb-1">Discover Feed</h2>
          <p className="text-zinc-500 text-xs mb-4">Add your own YouTube API key for a personalized Discover feed</p>

          <label className="text-zinc-400 text-sm mb-1 block">YouTube API Key</label>
          <input
            className="w-full bg-zinc-800 text-white rounded-lg px-4 py-3 mb-3 outline-none text-sm font-mono"
            value={youtubeApiKey}
            onChange={e => setYoutubeApiKey(e.target.value)}
            placeholder="AIza..."
          />

          <button
            onClick={saveProfile}
            disabled={saving}
            className="w-full bg-violet-600 hover:bg-violet-700 disabled:bg-zinc-700 text-white font-semibold py-3 rounded-lg transition text-sm"
          >
            {saving ? 'Saving...' : 'Save API Key'}
          </button>
        </div>

        {/* Change Password */}
        <div className="bg-zinc-900 rounded-2xl p-6 mb-4">
          <h2 className="text-white font-bold text-lg mb-4">Change Password</h2>

          <label className="text-zinc-400 text-sm mb-1 block">New Password</label>
          <input
            className="w-full bg-zinc-800 text-white rounded-lg px-4 py-3 mb-3 outline-none text-sm"
            type="password"
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            placeholder="New password"
          />

          <label className="text-zinc-400 text-sm mb-1 block">Confirm Password</label>
          <input
            className="w-full bg-zinc-800 text-white rounded-lg px-4 py-3 mb-3 outline-none text-sm"
            type="password"
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
          />

          <button
            onClick={changePassword}
            disabled={saving}
            className="w-full bg-violet-600 hover:bg-violet-700 disabled:bg-zinc-700 text-white font-semibold py-3 rounded-lg transition text-sm"
          >
            {saving ? 'Saving...' : 'Change Password'}
          </button>
        </div>

        {/* Sign Out */}
        <div className="bg-zinc-900 rounded-2xl p-6">
          <h2 className="text-white font-bold text-lg mb-4">Account</h2>
          <button
            onClick={signOut}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-lg transition text-sm"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  )
}