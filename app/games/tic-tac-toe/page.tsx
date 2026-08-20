'use client'

import { useState } from 'react'

type Cell = 'X' | 'O' | null

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

function getWinner(board: Cell[]): Cell {
  for (const [a, b, c] of LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a]
    }
  }
  return null
}

export default function TicTacToePage() {
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null))
  const [turn, setTurn] = useState<'X' | 'O'>('X')
  const [scores, setScores] = useState({ X: 0, O: 0 })

  const winner = getWinner(board)
  const isDraw = !winner && board.every((c) => c !== null)

  const play = (i: number) => {
    if (board[i] || winner) return
    const next = [...board]
    next[i] = turn
    setBoard(next)
    const w = getWinner(next)
    if (w) setScores((s) => ({ ...s, [w]: s[w] + 1 }))
    setTurn(turn === 'X' ? 'O' : 'X')
  }

  const reset = () => {
    setBoard(Array(9).fill(null))
    setTurn('X')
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
        <h2 className="text-2xl font-bold mb-2">Tic-Tac-Toe</h2>

        <div className="flex gap-6 text-sm text-zinc-400 mb-4">
          <span>X: {scores.X}</span>
          <span>O: {scores.O}</span>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4">
          {board.map((cell, i) => (
            <button
              key={i}
              onClick={() => play(i)}
              className="w-20 h-20 bg-zinc-900 hover:bg-zinc-800 rounded-xl text-3xl font-bold flex items-center justify-center transition"
            >
              <span className={cell === 'X' ? 'text-violet-400' : 'text-amber-400'}>{cell}</span>
            </button>
          ))}
        </div>

        <p className="text-zinc-400 mb-4">
          {winner ? `${winner} wins!` : isDraw ? "It's a draw!" : `${turn}'s turn`}
        </p>

        <button
          onClick={reset}
          className="bg-violet-600 hover:bg-violet-700 text-white text-sm px-4 py-2 rounded-lg transition"
        >
          New Round
        </button>
      </div>
    </div>
  )
}