import { NextResponse } from 'next/server'

function parseDuration(duration: string): number {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
  if (!match) return 9999
  const hours = parseInt(match[1] ?? '0')
  const minutes = parseInt(match[2] ?? '0')
  const seconds = parseInt(match[3] ?? '0')
  return hours * 3600 + minutes * 60 + seconds
}

const CATEGORIES = ['20', '24', '10', '28', '25']

export async function GET(request: Request) {
  const apiKey = process.env.YOUTUBE_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'No API key' }, { status: 500 })

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get('page') ?? '0')

  try {
    const allVideos: any[] = []
    const categoryIndex = page % CATEGORIES.length
    const categoriesToFetch = [
      CATEGORIES[categoryIndex],
      CATEGORIES[(categoryIndex + 1) % CATEGORIES.length],
      CATEGORIES[(categoryIndex + 2) % CATEGORIES.length],
    ]

    for (const categoryId of categoriesToFetch) {
      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&chart=mostPopular&regionCode=CA&relevanceLanguage=en&videoCategoryId=${categoryId}&maxResults=15&key=${apiKey}`
      )
      const data = await res.json()
      if (data.items) allVideos.push(...data.items)
    }

    const shorts = allVideos.filter((video: any) => {
      const duration = video.contentDetails?.duration ?? ''
      return parseDuration(duration) <= 60
    })

    const seen = new Set()
    const unique = shorts.filter((video: any) => {
      if (seen.has(video.id)) return false
      seen.add(video.id)
      return true
    })

    // Shuffle for variety
    const shuffled = unique.sort(() => Math.random() - 0.5)

    const fallback = unique.length < 3
      ? allVideos.filter((v: any) => parseDuration(v.contentDetails?.duration ?? '') <= 180)
      : shuffled

    return NextResponse.json({ items: fallback.length ? fallback : shuffled })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}