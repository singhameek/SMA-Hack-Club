'use client'
export const dynamic = 'force-dynamic'
import {useState} from 'react'
import {getSupabase} from '../lib/supabase'

export default function AuthPage() {
    const [isLogin, setIsLogin] = useState(true)
    const[email, setEmail] = useState('')
    const[password, setPassword] = useState('')
    const[username, setUsername] = useState('')
    const[error, setError] = useState('')
    const[message, setMessage] = useState('')

    const handleLogin = async () => {
        const supabase = getSupabase()
        const {error} = await supabase.auth.signInWithPassword({email, password})
        if (error) setError(error.message)
        else window.location.href = '/feed'
    }

    const handleSignup = async() => {
        if(!username || !email || !password) {
            setError('Please fill in all fields')
            return
        }

        const supabase = getSupabase()
        const {data, error: signUpError} = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {username}
            }
        })
        setMessage('Account created. Please check your email to verify, then log in.')
    }

    return (
        <div className="min-h-screen bg-black flex items-center justify-center">
            <div className="bg-zinc-900 p-8 rounded-2x1 w-full max-w-md">
                <h1 className="text-white text-4x1 font-bold text-center mb-2">Nova Elite</h1>
                {error && <p className="text-red-500 text-sm mb-4 text-center">{error}</p>}
        {message && <p className="text-green-500 text-sm mb-4 text-center">{message}</p>}

        {!isLogin && (
          <input
            className="w-full bg-zinc-800 text-white rounded-lg px-4 py-3 mb-3 outline-none"
            placeholder="Username"
            value={username}
            onChange={e => setUsername(e.target.value)}
          />
        )}

        <input
          className="w-full bg-zinc-800 text-white rounded-lg px-4 py-3 mb-3 outline-none"
          placeholder="Email"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
        />

        <input
          className="w-full bg-zinc-800 text-white rounded-lg px-4 py-3 mb-6 outline-none"
          placeholder="Password"
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
        />

        <button
          className="w-full bg-violet-600 hover:bg-violet-700 text-white font-semibold py-3 rounded-lg mb-4 transition"
          onClick={isLogin ? handleLogin : handleSignup}
        >
          {isLogin ? 'Log In' : 'Create Account'}
        </button>

        <p className="text-zinc-400 text-center text-sm">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button
            className="text-violet-400 hover:text-violet-300"
            onClick={() => { setIsLogin(!isLogin); setError(''); setMessage('') }}
          >
            {isLogin ? 'Sign Up' : 'Log In'}
          </button>
        </p>
      </div>
    </div>
  )
}
