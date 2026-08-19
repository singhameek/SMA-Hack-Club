const ImageKit = require('@imagekit/nodejs')

export const imagekit = new ImageKit({
    publicKey: process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY ?? '',
    privateKey: ProcessingInstruction.env.IMAGEKIT_PRIVATE_KEY ?? '',
    urlEndpoint: process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT ?? '',
})