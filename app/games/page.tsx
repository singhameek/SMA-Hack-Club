'use client'

const games = [
  {
    name: 'Flappy Bird',
    description: 'Flap through the pipes without crashing.',
    href: '/games/flappy-bird',
    emoji: '🐦',
  },
]

export default function GamesPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <nav className="fixed top-0 w-full bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex justify-between items-center z-50">
        <h1 className="text-xl font-bold text-violet-400">Nova Elite</h1>
        <div className="flex gap-4 items-center">
          <button onClick={() => window.location.href = '/feed'} className="text-zinc-400 hover:text-white text-sm">Feed</button>
          <button onClick={() => window.location.href = '/reels'} className="text-zinc-400 hover:text-white text-sm">Reels</button>
          <button onClick={() => window.location.href = '/messages'} className="text-zinc-400 hover:text-white text-sm">Messages</button>
          <button onClick={() => window.location.href = '/search'} className="text-zinc-400 hover:text-white text-sm">Search</button>
          <button onClick={() => window.location.href = '/profile'} className="text-zinc-400 hover:text-white text-sm">Profile</button>
        </div>
      </nav>

      <div className="max-w-xl mx-auto pt-24 pb-8 px-4">
        <h2 className="text-2xl font-bold mb-6">Games</h2>

        <div className="flex flex-col gap-3">
          {games.map((game) => (
            <button
              key={game.href}
              onClick={() => (window.location.href = game.href)}
              className="flex items-center gap-4 bg-zinc-900 hover:bg-zinc-800 rounded-2xl p-4 text-left transition"
            >
              <div className="text-3xl">{game.emoji}</div>
              <div>
                <div className="font-semibold">{game.name}</div>
                <div className="text-zinc-400 text-sm">{game.description}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
