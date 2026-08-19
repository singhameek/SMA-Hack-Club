import { NextRequest, NextResponse } from 'next/server'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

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
    const { fileName, fileType, userId } = await req.json()
    const key = `${userId}/${Date.now()}-${fileName}`

    const command = new PutObjectCommand({
      Bucket: process.env.BACKBLAZE_BUCKET_NAME ?? '',
      Key: key,
      ContentType: fileType,
      Metadata: {
        'x-amz-acl': 'private',
      },
    })

    const signedUrl = await getSignedUrl(s3, command, {
      expiresIn: 3600,
      unhoistableHeaders: new Set(['x-amz-acl']),
    })

    return NextResponse.json({ signedUrl, key })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}