import path from 'node:path'
import sharp from 'sharp'
import { execSdb, execWinfo, pullFile } from './transport'
import { ScreenshotOptions, ScreenshotResult } from './types'

export async function getDisplayInfo(): Promise<{ width: number; height: number }> {
  try {
    const output = await execWinfo('-screen_info')
    const match = output.match(/\(\s*(\d+)\s*x\s*(\d+)\s*\)/)

    if (match) {
      return {
        width: Number(match[1]),
        height: Number(match[2])
      }
    }
  } catch {
    // Fall through to defaults below.
  }

  return { width: 1920, height: 1080 }
}

export async function screenshot(opts: ScreenshotOptions): Promise<ScreenshotResult> {
  await execSdb('enlightenment_info -dump_screen', { rootRequired: true })

  const outputPath = path.resolve(opts.path)
  const maxEdge = opts.maxEdge ?? 1568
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

  if (longestSide > maxEdge) {
    const resized = await image
      .resize({
        width: originalWidth >= originalHeight ? maxEdge : undefined,
        height: originalHeight > originalWidth ? maxEdge : undefined,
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
