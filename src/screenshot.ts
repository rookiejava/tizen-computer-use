import path from 'node:path'
import sharp from 'sharp'
import { execSdb, execWinfo, pullFile } from './transport'
import { ScreenshotOptions, ScreenshotResult, WindowContext } from './types'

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

type ParsedWindow = {
  appName?: string
  isFullscreen: boolean
  name: string
}

export async function getWindowContext(): Promise<WindowContext> {
  try {
    const output = await execWinfo('-topvwins')
    const parsedWindows = output
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => /^\d+/.test(line))
      .map(parseWindowLine)
      .filter((windowInfo): windowInfo is ParsedWindow => windowInfo !== null)

    const visibleWindows = parsedWindows
      .map((windowInfo) => windowInfo.name)
      .filter((name) => Boolean(name) && !/^(NO NAME|Cursor)$/i.test(name))

    const fullscreenWindow = parsedWindows.find((windowInfo) => windowInfo.isFullscreen && windowInfo.name !== 'unknown')
    const appWindow = parsedWindows.find((windowInfo) => windowInfo.appName && windowInfo.appName !== 'unknown')
    const titledWindow = parsedWindows.find((windowInfo) => windowInfo.name !== 'unknown')

    return {
      foreground: fullscreenWindow?.appName ?? fullscreenWindow?.name ?? appWindow?.appName ?? titledWindow?.name ?? 'unknown',
      windows: visibleWindows,
      fullscreenApp: Boolean(fullscreenWindow)
    }
  } catch {
    return {
      foreground: 'unknown',
      windows: [],
      fullscreenApp: false
    }
  }
}

function parseWindowLine(line: string): ParsedWindow | null {
  const columns = line.split(/\s{2,}/).map((value) => value.trim()).filter(Boolean)
  const appName = extractAppName(line)
  const title = extractWindowTitle(columns, appName)

  return {
    appName,
    isFullscreen: isFullscreenWindow(line),
    name: title ?? appName ?? 'unknown'
  }
}

function extractAppName(line: string): string | undefined {
  const match = line.match(/\/usr\/apps\/[^/\s]+\/bin\/([^/\s]+)\.dll/i)
  return match?.[1]
}

function extractWindowTitle(columns: string[], appName?: string): string | undefined {
  for (let i = columns.length - 1; i >= 0; i -= 1) {
    const value = columns[i]

    if (!value) {
      continue
    }

    if (appName && value.includes(appName)) {
      return appName
    }

    if (/^\/usr\/apps\//.test(value)) {
      continue
    }

    if (/^[\d.-]+$/.test(value)) {
      continue
    }

    if (/^(yes|no|true|false)$/i.test(value)) {
      continue
    }

    return value
  }

  return undefined
}

function isFullscreenWindow(line: string): boolean {
  const hasOpaqueFlag = /\bOpaq\(O\)\b/i.test(line) || /\bO\b/.test(line)
  const hasFullscreenSize = /(1920\s*x\s*1080|0\s+0\s+1920\s+1080|1920\s+1080)/.test(line)
  return hasOpaqueFlag && hasFullscreenSize
}

export async function screenshot(opts: ScreenshotOptions): Promise<ScreenshotResult> {
  await execSdb('rm -f /tmp/dump_screen.png', { rootRequired: true })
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
