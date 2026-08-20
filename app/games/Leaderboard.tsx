'use client'

import { useEffect, useState } from 'react'
import { getTopScores, type LeaderboardEntry } from '../../lib/useGameScore'

type Props = {
  game: string
  title?: string
}

export default function Leaderboard({
  game,
  title = 'Leaderboard',
}: Props) {
  const [scores, setScores] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function loadScores() {
      setLoading(true)
      const entries = await getTopScores(game)
      if (active) {
        setScores(entries)
        setLoading(false)
      }
    }

    void loadScores()

    return () => {
      active = false
    }
  }, [game])

  return (
    <section className="w-full mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
      <h3 className="mb-3 text-center text-lg font-bold text-violet-300">
        {title}
      </h3>

      {loading ? (
        <p className="text-center text-sm text-zinc-500">Loading scores…</p>
      ) : scores.length === 0 ? (
        <p className="text-center text-sm text-zinc-500">
          No scores yet. Be the first!
        </p>
      ) : (
        <ol className="space-y-2">
          {scores.map((entry, index) => (
            <li
              key={`${entry.created_at}-${index}`}
              className="flex items-center justify-between rounded-lg bg-zinc-800 px-3 py-2 text-sm"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="w-5 font-bold text-violet-400">
                  {index + 1}
                </span>

                {entry.profiles?.avatar_url ? (
                  <img
                    src={entry.profiles.avatar_url}
                    alt=""
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-7 w-7 rounded-full bg-violet-700" />
                )}

                <span className="truncate text-zinc-200">
                  {entry.profiles?.username ?? 'Anonymous'}
                </span>
              </div>

              <span className="font-semibold text-amber-300">{entry.score}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}