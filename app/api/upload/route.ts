import { NextRequest, NextResponse } from 'next/server'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { createClient } from '@supabase/supabase-js'

const s3 = new S3Client({
  endpoint: `https://s3.${process.env.BACKBLAZE_REGION ?? 'us-west-004'}.backblazeb2.com`,
  region: process.env.BACKBLAZE_REGION ?? 'us-west-004',
  credentials: {
    accessKeyId: process.env.BACKBLAZE_KEY_ID ?? '',
    secretAccessKey: process.env.BACKBLAZE_APPLICATION_KEY ?? '',
  },
  forcePathStyle: true,
})

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('file') as File
    const userId = formData.get('userId') as string
    const caption = formData.get('caption') as string
    const isReel = formData.get('isReel') === 'true'

    console.log('Upload started for userId:', userId)
    console.log('isReel:', isReel)

    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    if (!userId) return NextResponse.json({ error: 'No userId provided' }, { status: 400 })

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const fileExt = file.name.split('.').pop()
    const fileName = `${userId}/${Date.now()}.${fileExt}`
    const mediaType = file.type.startsWith('video/') ? 'video' : 'image'

    console.log('Uploading to Backblaze:', fileName)

    try {
      await s3.send(new PutObjectCommand({
        Bucket: process.env.BACKBLAZE_BUCKET_NAME ?? '',
        Key: fileName,
        Body: buffer,
        ContentType: file.type,
      }))
      console.log('Backblaze upload success')
    } catch (s3err: any) {
      console.error('Backblaze error:', s3err.message)
      return NextResponse.json({ error: 'Storage upload failed: ' + s3err.message }, { status: 500 })
    }

   const mediaUrl = `${process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT}/${fileName}`
    console.log('Generated media URL:', mediaUrl)

    const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
)

    if (isReel) {
      const { error: reelError } = await supabase.from('reels').insert({
        user_id: userId,
        caption,
        video_url: mediaUrl,
      })
      if (reelError) {
        console.error('Reel insert error:', reelError.message)
        return NextResponse.json({ error: 'Database error: ' + reelError.message }, { status: 500 })
      }
      console.log('Reel saved to Supabase')
    } else {
      const { error: postError } = await supabase.from('posts').insert({
        user_id: userId,
        caption,
        media_url: mediaUrl,
        media_type: mediaType,
      })
      if (postError) {
        console.error('Post insert error:', postError.message)
        return NextResponse.json({ error: 'Database error: ' + postError.message }, { status: 500 })
      }
      console.log('Post saved to Supabase')
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Upload error:', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}