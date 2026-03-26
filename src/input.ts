import { execWinfo } from './transport'
import { ClickOptions, Point, ScrollOptions } from './types'

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

export async function withTouchDevice(fn: () => Promise<void>): Promise<void> {
  await execWinfo('-init_device --type=touch')
  try {
    await fn()
  } finally {
    await execWinfo('-deinit_device')
  }
}

export async function withMouseDevice(fn: () => Promise<void>): Promise<void> {
  await execWinfo('-init_device --type=mouse')
  try {
    await fn()
  } finally {
    await execWinfo('-deinit_device')
  }
}

export async function click(opts: ClickOptions): Promise<void> {
  const count = opts.count ?? 1
  const x = Math.round(opts.point.x)
  const y = Math.round(opts.point.y)

  if (!opts.button || opts.button === 'left') {
    await withTouchDevice(async () => {
      for (let i = 0; i < count; i += 1) {
        await execWinfo(`-touchgen --axis=${x},${y}`)

        if (count > 1 && i < count - 1) {
          await sleep(50)
        }
      }
    })
    return
  }

  if (opts.button === 'right') {
    await withMouseDevice(async () => {
      await execWinfo('-mousegen --button=1')
    })
    return
  }

  await withMouseDevice(async () => {
    await execWinfo('-mousegen --button=2')
  })
}

export async function mouseMove(point: Point): Promise<void> {
  const x = Math.round(point.x)
  const y = Math.round(point.y)

  await withTouchDevice(async () => {
    await execWinfo(`-touchgen --axis=${x},${y} --state=move`)
  })
}

export async function scroll(opts: ScrollOptions): Promise<void> {
  const amount = Math.max(0, Math.trunc(opts.amount))

  await withMouseDevice(async () => {
    for (let i = 0; i < amount; i += 1) {
      switch (opts.direction) {
        case 'up':
          await execWinfo('-mousegen --wheel=-1')
          break
        case 'down':
          await execWinfo('-mousegen --wheel=1')
          break
        case 'left':
          await execWinfo('-mousegen --hwheel=-1')
          break
        case 'right':
          await execWinfo('-mousegen --hwheel=1')
          break
      }

      if (i < amount - 1) {
        await sleep(30)
      }
    }
  })
}
