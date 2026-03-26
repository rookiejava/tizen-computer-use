import { execSdb } from './transport'
import { ClickOptions, Point, ScrollOptions } from './types'

export async function click(opts: ClickOptions): Promise<void> {
  const count = opts.count ?? 1
  const { x, y } = opts.point

  for (let i = 0; i < count; i += 1) {
    await execSdb(`input tap ${Math.round(x)} ${Math.round(y)}`)
  }
}

export async function mouseMove(point: Point): Promise<void> {
  const x = Math.round(point.x)
  const y = Math.round(point.y)
  await execSdb(`input swipe ${x} ${y} ${x} ${y} 0`)
}

export async function scroll(opts: ScrollOptions): Promise<void> {
  const dist = opts.amount * 100
  const cx = Math.round(opts.at?.x ?? 540)
  const cy = Math.round(opts.at?.y ?? 960)

  let x1 = cx
  let y1 = cy
  let x2 = cx
  let y2 = cy

  switch (opts.direction) {
    case 'up':
      y1 = cy + dist
      y2 = cy - dist
      break
    case 'down':
      y1 = cy - dist
      y2 = cy + dist
      break
    case 'left':
      x1 = cx + dist
      x2 = cx - dist
      break
    case 'right':
      x1 = cx - dist
      x2 = cx + dist
      break
  }

  await execSdb(`input swipe ${x1} ${y1} ${x2} ${y2} 300`)
}
