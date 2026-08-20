'use client'

import { useCallback, useEffect, useState } from 'react'

type Grid = number[][]

function emptyGrid(): Grid {
  return Array.from({ length: 4 }, () => Array(4).fill(0))
}

function addRandomTile(grid: Grid): Grid {
  const empty: [number, number][] = []
  grid.forEach((row, r) => row.forEach((v, c) => { if (v === 0) empty.push([r, c]) }))
  if (empty.length === 0) return grid
  const [r, c] = empty[Math.floor(Math.random() * empty.length)]
  const next = grid.map((row) => [...row])
  next[r][c] = Math.random() < 0.9 ? 2 : 4
  return next
}

function slideRowLeft(row: number[]): { row: number[]; gained: number } {
  const filtered = row.filter((v) => v !== 0)
  let gained = 0
  for (let i = 0; i < filtered.length - 1; i++) {
    if (filtered[i] === filtered[i + 1]) {
      filtered[i] *= 2
      gained += filtered[i]
      filtered.splice(i + 1, 1)
    }
  }
  while (filtered.length < 4) filtered.push(0)
  return { row: filtered, gained }
}

function rotateGrid(grid: Grid): Grid {
  const next = emptyGrid()
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      next[c][3 - r] = grid[r][c]
    }
  }
  return next
}

function moveLeft(grid: Grid): { grid: Grid; moved: boolean; gained: number } {
  let moved = false
  let gained = 0
  const next = grid.map((row) => {
    const { row: newRow, gained: g } = slideRowLeft(row)
    gained += g
    if (newRow.some((v, i) => v !== row[i])) moved = true
    return newRow
  })
  return { grid: next, moved, gained }
}

function canMove(grid: Grid): boolean {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (grid[r][c] === 0) return true
      if (c < 3 && grid[r][c] === grid[r][c + 1]) return true
      if (r < 3 && grid[r][c] === grid[r + 1][c]) return true
    }
  }
  return false
}

const TILE_COLORS: Record<number, string> = {
  2: 'bg-zinc-800 text-zinc-200',
  4: 'bg-zinc-700 text-zinc-100',
  8: 'bg-amber-700 text-white',
  16: 'bg-amber-600 text-white',
  32: 'bg-orange-600 text-white',
  64: 'bg-orange-500 text-white',
  128: 'bg-yellow-500 text-white',
  256: 'bg-yellow-400 text-black',
  512: 'bg-yellow-300 text-black',
  1024: 'bg-violet-500 text-white',
  2048: 'bg-violet-400 text-white',
}

export default function Game2048Page() {
  const [grid, setGrid] = useState<Grid>(() => addRandomTile(addRandomTile(emptyGrid())))
  const [score, setScore] = useState(0)
  const [gameOver, setGameOver] = useState(false)

  const move = useCallback((direction: 'left' | 'right' | 'up' | 'down') => {
    setGrid((current) => {
      let working = current
      let rotations = 0
      if (direction === 'up') rotations = 3
      if (direction === 'right') rotations = 2
      if (direction === 'down') rotations = 1

      for (let i = 0; i < rotations; i++) working = rotateGrid(working)
      const { grid: moved, moved: didMove, gained } = moveLeft(working)
      let result = moved
      for (let i = 0; i < (4 - rotations) % 4; i++) result = rotateGrid(result)

      if (!didMove) return current

      setScore((s) => s + gained)
      const withNewTile = addRandomTile(result)
      if (!canMove(withNewTile)) setGameOver(true)
      return withNewTile
    })
  }, [])

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (gameOver) return
      if (e.code === 'ArrowLeft') move('left')
      else if (e.code === 'ArrowRight') move('right')
      else if (e.code === 'ArrowUp') move('up')
      else if (e.code === 'ArrowDown') move('down')
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [move, gameOver])

  const reset = () => {
    setGrid(addRandomTile(addRandomTile(emptyGrid())))
    setScore(0)
    setGameOver(false)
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
        <h2 className="text-2xl font-bold mb-2">2048</h2>
        <p className="text-zinc-400 mb-4">Score: {score}</p>

        <div className="bg-zinc-900 p-2 rounded-xl grid grid-cols-4 gap-2 mb-4">
          {grid.map((row, r) =>
            row.map((value, c) => (
              <div
                key={`${r}-${c}`}
                className={`w-16 h-16 rounded-lg flex items-center justify-center font-bold text-lg ${
                  value ? TILE_COLORS[value] ?? 'bg-violet-300 text-black' : 'bg-zinc-800'
                }`}
              >
                {value || ''}
              </div>
            ))
          )}
        </div>

        {gameOver && <p className="text-red-400 font-semibold mb-4">Game over!</p>}

        <button
          onClick={reset}
          className="bg-violet-600 hover:bg-violet-700 text-white text-sm px-4 py-2 rounded-lg transition mb-2"
        >
          New Game
        </button>
        <p className="text-zinc-500 text-sm">Use arrow keys to slide tiles</p>
      </div>
    </div>
  )
}