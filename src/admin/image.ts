// Screenshots are shown at 16:10, so every upload is cut to that shape and size in the
// browser first. The owner can pick any image and the cards still line up and load fast.
export const SHOT_WIDTH = 960
export const SHOT_HEIGHT = 600

/** Where to cut a source image so it fills the card: full width from the top, or centred if it is too wide. */
export function coverCrop(width: number, height: number) {
  const target = SHOT_WIDTH / SHOT_HEIGHT
  if (width / height > target) {
    const cropWidth = height * target
    return { x: (width - cropWidth) / 2, y: 0, width: cropWidth, height }
  }
  return { x: 0, y: 0, width, height: width / target }
}

/** Resizes a picked image to 960×600, as WebP where the browser can write it. */
export async function prepareScreenshot(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = SHOT_WIDTH
    canvas.height = SHOT_HEIGHT
    const context = canvas.getContext('2d')
    if (!context) throw new Error('This browser cannot resize images.')
    const crop = coverCrop(bitmap.width, bitmap.height)
    context.drawImage(bitmap, crop.x, crop.y, crop.width, crop.height, 0, 0, SHOT_WIDTH, SHOT_HEIGHT)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82))
    if (!blob) throw new Error('The image could not be prepared for upload.')
    return blob
  } finally {
    bitmap.close()
  }
}
