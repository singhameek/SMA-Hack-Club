'use client'

import { useEffect, useRef } from 'react'

const GRID = 20
const CELL = 20
const SIZE = GRID * CELL

type Point = { x: number; y: number }

export default function SnakePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const context = ctx

    const state = {
      snake: [{ x: 10, y: 10 }] as Point[],
      direction: { x: 1, y: 0 },
      nextDirection: { x: 1, y: 0 },
      food: { x: 5, y: 5 } as Point,
      score: 0,
      status: 'ready' as 'ready' | 'playing' | 'gameover',
      tickAccumulator: 0,
    }

    function randomFood(): Point {
      let point: Point
      do {
        point = {
          x: Math.floor(Math.random() * GRID),
          y: Math.floor(Math.random() * GRID),
        }
      } while (state.snake.some((s) => s.x === point.x && s.y === point.y))
      return point
    }

    function reset() {
      state.snake = [{ x: 10, y: 10 }]
      state.direction = { x: 1, y: 0 }
      state.nextDirection = { x: 1, y: 0 }
      state.food = randomFood()
      state.score = 0
      state.status = 'playing'
    }

    function handleKey(e: KeyboardEvent) {
      const { x, y } = state.direction
      if (e.code === 'ArrowUp' && y === 0) state.nextDirection = { x: 0, y: -1 }
      else if (e.code === 'ArrowDown' && y === 0) state.nextDirection = { x: 0, y: 1 }
      else if (e.code === 'ArrowLeft' && x === 0) state.nextDirection = { x: -1, y: 0 }
      else if (e.code === 'ArrowRight' && x === 0) state.nextDirection = { x: 1, y: 0 }
      else if (e.code === 'Space') {
        if (state.status !== 'playing') reset()
      }
    }

    function handleClick() {
      if (state.status !== 'playing') reset()
    }

    window.addEventListener('keydown', handleKey)
    canvas.addEventListener('click', handleClick)

    function update() {
      if (state.status !== 'playing') return
      state.direction = state.nextDirection
      const head = state.snake[0]
      const newHead = { x: head.x + state.direction.x, y: head.y + state.direction.y }

      if (
        newHead.x < 0 || newHead.x >= GRID ||
        newHead.y < 0 || newHead.y >= GRID ||
        state.snake.some((s) => s.x === newHead.x && s.y === newHead.y)
      ) {
        state.status = 'gameover'
        return
      }

      state.snake.unshift(newHead)
      if (newHead.x === state.food.x && newHead.y === state.food.y) {
        state.score += 1
        state.food = randomFood()
      } else {
        state.snake.pop()
      }
    }

    function draw() {
      context.fillStyle = '#18181b'
      context.fillRect(0, 0, SIZE, SIZE)

      context.fillStyle = '#f43f5e'
      context.fillRect(state.food.x * CELL, state.food.y * CELL, CELL - 1, CELL - 1)

      context.fillStyle = '#8b5cf6'
      state.snake.forEach((seg, i) => {
        context.fillStyle = i === 0 ? '#a78bfa' : '#8b5cf6'
        context.fillRect(seg.x * CELL, seg.y * CELL, CELL - 1, CELL - 1)
      })

      context.fillStyle = '#fff'
      context.font = 'bold 20px sans-serif'
      context.textAlign = 'center'
      context.fillText(String(state.score), SIZE / 2, 30)

      if (state.status !== 'playing') {
        context.font = '16px sans-serif'
        context.fillText(
          state.status === 'ready' ? 'Click or press space to start' : 'Game Over — click to restart',
          SIZE / 2,
          SIZE / 2
        )
      }
    }

    let frameId: number
    const SPEED_MS = 120
    let lastTime = 0

    function loop(time: number) {
      if (time - lastTime > SPEED_MS) {
        update()
        lastTime = time
      }
      draw()
      frameId = requestAnimationFrame(loop)
    }
    frameId = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(frameId)
      window.removeEventListener('keydown', handleKey)
      canvas.removeEventListener('click', handleClick)
    }
  }, [])

  return (
    <div className="min-h-screen bg-black text-white">
      <nav className="fixed top-0 w-full bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex justify-between items-center z-50">
        <h1 className="text-xl font-bold text-violet-400">Nova Elite</h1>
        <button onClick={() => window.location.href = '/games'} className="text-zinc-400 hover:text-white text-sm">
          ← Games
        </button>
      </nav>

      <div className="min-h-screen flex flex-col items-center justify-center pt-16">
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          className="border-4 border-black"
        />
        <p className="text-zinc-500 text-sm mt-4">Arrow keys to move, space/click to start</p>
      </div>
    </div>
  )
}