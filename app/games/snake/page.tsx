'use client'

import { useEffect, useRef, useState } from 'react'
import Leaderboard from '../Leaderboard'
import { submitScore } from '../../../lib/useGameScore'

const HOLE_COUNT = 9
const GAME_DURATION = 30

export default function WhackAMolePage() {
  const [activeHole, setActiveHole] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION)
  const [status, setStatus] = useState<'ready' | 'playing' | 'gameover'>('ready')

  const scoreRef = useRef(0)
  const moleTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const countdownInterval = useRef<ReturnType<typeof setInterval> | null>(null)

  const stopTimers = () => {
    if (moleTimeout.current) clearTimeout(moleTimeout.current)
    if (countdownInterval.current) clearInterval(countdownInterval.current)
  }

  const spawnMole = () => {
    const hole = Math.floor(Math.random() * HOLE_COUNT)
    setActiveHole(hole)

    moleTimeout.current = setTimeout(() => {
      setActiveHole(null)
      moleTimeout.current = setTimeout(spawnMole, 200 + Math.random() * 400)
    }, 500 + Math.random() * 500)
  }

  const endGame = () => {
    stopTimers()
    setStatus('gameover')
    setActiveHole(null)
    void submitScore('whack-a-mole', scoreRef.current)
  }

  const start = () => {
    stopTimers()
    scoreRef.current = 0
    setScore(0)
    setTimeLeft(GAME_DURATION)
    setStatus('playing')
    spawnMole()

    countdownInterval.current = setInterval(() => {
      setTimeLeft((time) => {
        if (time <= 1) {
          endGame()
          return 0
        }
        return time - 1
      })
    }, 1000)
  }

  useEffect(() => stopTimers, [])

  const whack = (hole: number) => {
    if (status !== 'playing' || hole !== activeHole) return

    scoreRef.current += 1
    setScore(scoreRef.current)
    setActiveHole(null)
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <nav className="fixed top-0 z-50 flex w-full items-center justify-between border-b border-zinc-800 bg-zinc-900 px-6 py-4">
        <h1 className="text-xl font-bold text-violet-400">Nova Elite</h1>
        <button
          onClick={() => (window.location.href = '/games')}
          className="text-sm text-zinc-400 hover:text-white"
        >
          ← Games
        </button>
      </nav>

      <main className="mx-auto flex max-w-sm flex-col items-center px-4 pb-8 pt-28">
        <h2 className="mb-2 text-2xl font-bold">Whack-a-Mole</h2>

        <div className="mb-4 flex gap-6 text-sm text-zinc-400">
          <span>Score: {score}</span>
          <span>Time: {timeLeft}s</span>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-3">
          {Array.from({ length: HOLE_COUNT }).map((_, index) => (
            <button
              key={index}
              onClick={() => whack(index)}
              className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 border-zinc-800 bg-zinc-900 text-4xl"
            >
              {activeHole === index && status === 'playing' ? '🐹' : ''}
            </button>
          ))}
        </div>

        {status === 'gameover' && (
          <p className="mb-4 font-semibold text-emerald-400">
            Final score: {score}!
          </p>
        )}

        <button
          onClick={start}
          disabled={status === 'playing'}
          className="rounded-lg bg-violet-600 px-4 py-2 text-sm text-white transition hover:bg-violet-700 disabled:bg-zinc-700"
        >
          {status === 'ready'
            ? 'Start'
            : status === 'playing'
              ? 'Playing…'
              : 'Play Again'}
        </button>

        <Leaderboard game="whack-a-mole" />
      </main>
    </div>
  )
}