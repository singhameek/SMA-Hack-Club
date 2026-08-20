import { getSupabase } from './supabase'

export type LeaderboardEntry = {
  score: number
  created_at: string
  profiles: {
    username: string | null
    avatar_url: string | null
  } | null
}

export async function submitScore(game: string, score: number) {
  if (score <= 0) return

  const supabase = getSupabase()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) return

  await supabase.from('game_scores').insert({
    user_id: userData.user.id,
    game,
    score,
  })
}

export async function getTopScores(
  game: string,
  limit = 10,
): Promise<LeaderboardEntry[]> {
  const supabase = getSupabase()

  const { data } = await supabase
    .from('game_scores')
    .select('score, created_at, profiles(username, avatar_url)')
    .eq('game', game)
    .order('score', { ascending: false })
    .limit(limit)

  return (data as LeaderboardEntry[] | null) ?? []
}