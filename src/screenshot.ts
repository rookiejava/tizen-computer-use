import path from 'node:path'
import sharp from 'sharp'
import { pullFile, execSdb } from './transport'
import { ScreenshotOptions, ScreenshotResult } from './types'

export async function screenshot(opts: ScreenshotOptions): Promise<ScreenshotResult> {
  await execSdb('enlightenment_info -dump_screen', { rootRequired: true })

  const outputPath = path.resolve(opts.path)
  await pullFile('/tmp/dump_screen.png', outputPath)

  const image = sharp(outputPath)
  const metadata = await image.metadata()
  const originalWidth = metadata.width ?? 0
  const originalHeight = metadata.height ?? 0

  if (originalWidth <= 0 || originalHeight <= 0) {
    throw new Error('Failed to read screenshot dimensions')
  }

  let savedWidth = originalWidth
  let savedHeight = originalHeight
  const longestSide = Math.max(originalWidth, originalHeight)

  if (longestSide > 1568) {
    const resized = await image
      .resize({
        width: originalWidth >= originalHeight ? 1568 : undefined,
        height: originalHeight > originalWidth ? 1568 : undefined,
        fit: 'inside',
        withoutEnlargement: true
      })
      .png()
      .toBuffer()

    await sharp(resized).toFile(outputPath)
    const resizedMetadata = await sharp(outputPath).metadata()
    savedWidth = resizedMetadata.width ?? originalWidth
    savedHeight = resizedMetadata.height ?? originalHeight
  }

  return {
    path: outputPath,
    coordMap: `0,0,${originalWidth},${originalHeight},${savedWidth},${savedHeight}`,
    width: savedWidth,
    height: savedHeight
  }
}
