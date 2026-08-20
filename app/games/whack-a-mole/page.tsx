'use client'

import { useEffect, useRef, useState } from 'react'

const HOLE_COUNT = 9
const GAME_DURATION = 30

export default function WhackAMolePage() {
  const [activeHole, setActiveHole] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION)
  const [status, setStatus] = useState<'ready' | 'playing' | 'gameover'>('ready')
  const moleTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const countdownInterval = useRef<ReturnType<typeof setInterval> | null>(null)

  const spawnMole = () => {
    const hole = Math.floor(Math.random() * HOLE_COUNT)
    setActiveHole(hole)
    const showTime = 500 + Math.random() * 500
    moleTimeout.current = setTimeout(() => {
      setActiveHole(null)
      moleTimeout.current = setTimeout(spawnMole, 200 + Math.random() * 400)
    }, showTime)
  }

  const start = () => {
    setScore(0)
    setTimeLeft(GAME_DURATION)
    setStatus('playing')
    spawnMole()
    countdownInterval.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          endGame()
          return 0
        }
        return t - 1
      })
    }, 1000)
  }

  const endGame = () => {
    setStatus('gameover')
    setActiveHole(null)
    if (moleTimeout.current) clearTimeout(moleTimeout.current)
    if (countdownInterval.current) clearInterval(countdownInterval.current)
  }

  useEffect(() => {
    return () => {
      if (moleTimeout.current) clearTimeout(moleTimeout.current)
      if (countdownInterval.current) clearInterval(countdownInterval.current)
    }
  }, [])

  const whack = (hole: number) => {
    if (status !== 'playing' || hole !== activeHole) return
    setScore((s) => s + 1)
    setActiveHole(null)
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <nav className="fixed top-0 w-full bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex justify-between items-center z-50">
        <h1 className="text-xl font-bold text-violet-400">Nova Elite</h1>
        <button onClick={() => window.location.href = '/games'} className="text-zinc-400 hover:text-white text-sm">
          ← Games
        </button>
      </nav>

      <div className="max-w-sm mx-auto pt-28 pb-8 px-4 flex flex-col items-center">
        <h2 className="text-2xl font-bold mb-2">Whack-a-Mole</h2>

        <div className="flex gap-6 text-sm text-zinc-400 mb-4">
          <span>Score: {score}</span>
          <span>Time: {timeLeft}s</span>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          {Array.from({ length: HOLE_COUNT }).map((_, i) => (
            <button
              key={i}
              onClick={() => whack(i)}
              className="w-20 h-20 rounded-full bg-zinc-900 flex items-center justify-center text-4xl overflow-hidden border-4 border-zinc-800"
            >
              {activeHole === i && status === 'playing' ? '🐹' : ''}
            </button>
          ))}
        </div>

        {status === 'gameover' && (
          <p className="text-emerald-400 font-semibold mb-4">Final score: {score}!</p>
        )}

        <button
          onClick={start}
          disabled={status === 'playing'}
          className="bg-violet-600 hover:bg-violet-700 disabled:bg-zinc-700 text-white text-sm px-4 py-2 rounded-lg transition"
        >
          {status === 'ready' ? 'Start' : status === 'playing' ? 'Playing...' : 'Play Again'}
        </button>
      </div>
    </div>
  )
}