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
    const formData = await req.formData()
    const file = formData.get('file') as File
    const userId = formData.get('userId') as string

    if (!file || !userId) {
      return NextResponse.json({ error: 'Missing file or userId' }, { status: 400 })
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const fileExt = file.name.split('.').pop()
    const fileName = `avatars/${userId}.${fileExt}`

    await s3.send(new PutObjectCommand({
      Bucket: process.env.BACKBLAZE_BUCKET_NAME ?? '',
      Key: fileName,
      Body: buffer,
      ContentType: file.type,
    }))

    const avatarUrl = `${process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT}/${fileName}`

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
    )

    await supabase
      .from('profiles')
      .update({ avatar_url: avatarUrl })
      .eq('id', userId)

    return NextResponse.json({ success: true, avatarUrl })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}