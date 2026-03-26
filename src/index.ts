export { screenshot } from './screenshot'
export { click, mouseMove, scroll } from './input'
export { typeText, press } from './keyboard'

import { CoordMap, Point } from './types'

export function mapPointFromCoordMap(point: Point, coordMap: string): Point {
  const parsed = parseCoordMapOrThrow(coordMap)

  return {
    x: parsed.captureX + (point.x / parsed.imageWidth) * parsed.captureWidth,
    y: parsed.captureY + (point.y / parsed.imageHeight) * parsed.captureHeight
  }
}

export function parseCoordMapOrThrow(coordMap: string): CoordMap {
  const parts = coordMap.split(',').map((value) => Number(value.trim()))

  if (parts.length !== 6 || parts.some((value) => Number.isNaN(value))) {
    throw new Error(`Invalid coordMap: ${coordMap}`)
  }

  const [captureX, captureY, captureWidth, captureHeight, imageWidth, imageHeight] = parts

  return {
    captureX,
    captureY,
    captureWidth,
    captureHeight,
    imageWidth,
    imageHeight
  }
}
