import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'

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
    const { userId, caption, isReel, fileKey } = await req.json()

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
    )

    // Step 1 — download from Supabase buffer
    console.log('Downloading from Supabase buffer:', fileKey)
    const { data: fileData, error: downloadError } = await supabase
      .storage
      .from('nova-elite-buffer')
      .download(fileKey)

    if (downloadError || !fileData) {
      return NextResponse.json({ error: 'Failed to download from buffer: ' + downloadError?.message }, { status: 500 })
    }

    // Step 2 — upload to Backblaze
    const backblazeKey = `${userId}/${Date.now()}-${fileKey.split('/').pop()}`
    console.log('Uploading to Backblaze:', backblazeKey)

    const arrayBuffer = await fileData.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    await s3.send(new PutObjectCommand({
      Bucket: process.env.BACKBLAZE_BUCKET_NAME ?? '',
      Key: backblazeKey,
      Body: buffer,
      ContentType: fileData.type,
    }))

    console.log('Backblaze upload success')

    // Step 3 — build ImageKit URL
    const mediaUrl = `${process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT}/${backblazeKey}`

    // Step 4 — save to database
    if (isReel) {
      const { error } = await supabase.from('reels').insert({
        user_id: userId,
        caption,
        video_url: mediaUrl,
      })
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    } else {
      const { error } = await supabase.from('posts').insert({
        user_id: userId,
        caption,
        media_url: mediaUrl,
        media_type: 'video',
      })
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Step 5 — delete from Supabase buffer
    console.log('Deleting from buffer:', fileKey)
    await supabase.storage.from('nova-elite-buffer').remove([fileKey])

    return NextResponse.json({ success: true, mediaUrl })
  } catch (err: any) {
    console.error('Video upload error:', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}