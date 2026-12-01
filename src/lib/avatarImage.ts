/** Side in pixels of the saved photo. */
const AVATAR_SIZE = 512
const JPEG_QUALITY = 0.85

/**
 * Turns a chosen image into the square JPEG that is saved: centered, cropped
 * and scaled to 512x512. JPEG because Safari cannot encode WebP.
 * Throws when the file is not an image the browser can read.
 */
export async function toAvatarJpeg(file: Blob): Promise<Blob> {
  // Some phones give no type; decoding decides for them.
  if (file.type && !file.type.startsWith('image/')) throw new Error('Not an image')

  // Applies the photo's own orientation, as phones store it.
  const image = await createImageBitmap(file)
  try {
    const side = Math.min(image.width, image.height)
    const canvas = document.createElement('canvas')
    canvas.width = AVATAR_SIZE
    canvas.height = AVATAR_SIZE

    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas not available')

    // JPEG has no transparency: transparent parts become white, not black.
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE)
    context.imageSmoothingQuality = 'high'
    context.drawImage(
      image,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      AVATAR_SIZE,
      AVATAR_SIZE,
    )

    const jpeg = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY),
    )
    if (!jpeg || jpeg.type !== 'image/jpeg') throw new Error('Could not encode the photo')
    return jpeg
  } finally {
    image.close()
  }
}
