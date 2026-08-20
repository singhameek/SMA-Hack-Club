'use client'

import { useEffect, useState } from 'react'

const ICONS = ['🐦', '🐸', '🐙', '🦊', '🐢', '🐝', '🦁', '🐳']

type Card = { id: number; icon: string; flipped: boolean; matched: boolean }

function shuffle(icons: string[]): Card[] {
  const deck = [...icons, ...icons]
    .map((icon, id) => ({ id, icon, flipped: false, matched: false }))
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck.map((c, i) => ({ ...c, id: i }))
}

export default function MemoryMatchPage() {
  const [cards, setCards] = useState<Card[]>(() => shuffle(ICONS))
  const [selected, setSelected] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const [locked, setLocked] = useState(false)

  const won = cards.every((c) => c.matched)

  useEffect(() => {
    if (selected.length !== 2) return
    setLocked(true)
    setMoves((m) => m + 1)
    const [a, b] = selected
    const timer = setTimeout(() => {
      setCards((prev) => {
        const cardA = prev[a]
        const cardB = prev[b]
        if (cardA.icon === cardB.icon) {
          return prev.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c))
        }
        return prev.map((c, i) => (i === a || i === b ? { ...c, flipped: false } : c))
      })
      setSelected([])
      setLocked(false)
    }, 700)
    return () => clearTimeout(timer)
  }, [selected])

  const flip = (i: number) => {
    if (locked || cards[i].flipped || cards[i].matched || selected.length === 2) return
    setCards((prev) => prev.map((c, idx) => (idx === i ? { ...c, flipped: true } : c)))
    setSelected((prev) => [...prev, i])
  }

  const reset = () => {
    setCards(shuffle(ICONS))
    setSelected([])
    setMoves(0)
    setLocked(false)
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
        <h2 className="text-2xl font-bold mb-2">Memory Match</h2>
        <p className="text-zinc-400 mb-4">Moves: {moves}</p>

        <div className="grid grid-cols-4 gap-2 mb-4">
          {cards.map((card, i) => (
            <button
              key={card.id}
              onClick={() => flip(i)}
              className={`w-16 h-16 rounded-xl text-2xl flex items-center justify-center transition ${
                card.flipped || card.matched ? 'bg-violet-600' : 'bg-zinc-800 hover:bg-zinc-700'
              }`}
            >
              {card.flipped || card.matched ? card.icon : ''}
            </button>
          ))}
        </div>

        {won && <p className="text-emerald-400 font-semibold mb-4">Solved in {moves} moves! 🎉</p>}

        <button
          onClick={reset}
          className="bg-violet-600 hover:bg-violet-700 text-white text-sm px-4 py-2 rounded-lg transition"
        >
          New Game
        </button>
      </div>
    </div>
  )
}