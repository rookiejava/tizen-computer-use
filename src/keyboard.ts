import { execWinfo } from './transport'
import { PressOptions, TypeOptions } from './types'

export const KEY_MAP: Record<string, string> = {
  enter: 'ENTER',
  back: 'XF86Back',
  home: 'XF86HomePage',
  up: 'Up',
  down: 'Down',
  left: 'Left',
  right: 'Right',
  tab: 'Tab',
  escape: 'Escape',
  volumeup: 'XF86AudioRaiseVolume',
  volumedown: 'XF86AudioLowerVolume',
  mute: 'XF86AudioMute',
  play: 'XF86AudioPlay',
  pause: 'XF86AudioPause',
  playpause: 'XF86AudioPlay'
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

function quoteName(name: string): string {
  return JSON.stringify(name)
}

function normalizePressInput(opts: PressOptions): { key: string; count: number } {
  const trimmedKey = opts.key.trim()
  const explicitCount = opts.count ?? 1

  if (!trimmedKey) {
    return { key: '', count: explicitCount }
  }

  const tokens = trimmedKey.split(/\s+/).filter(Boolean)

  if (tokens.length > 1) {
    const firstToken = tokens[0].toLowerCase()
    const isRepeatedSingleKey = tokens.every((token) => token.toLowerCase() === firstToken)

    if (isRepeatedSingleKey) {
      return {
        key: tokens[0],
        count: tokens.length
      }
    }
  }

  return {
    key: trimmedKey,
    count: explicitCount
  }
}

export async function withKeyboardDevice(fn: () => Promise<void>): Promise<void> {
  await execWinfo('-init_device --type=keyboard')
  try {
    await fn()
  } finally {
    await execWinfo('-deinit_device')
  }
}

export async function typeText(opts: TypeOptions): Promise<void> {
  await withKeyboardDevice(async () => {
    for (let i = 0; i < opts.text.length; i += 1) {
      const char = opts.text[i]
      await execWinfo(`-keygen --name=${quoteName(char)}`)

      if (opts.delayMs && i < opts.text.length - 1) {
        await sleep(opts.delayMs)
      }
    }
  })
}

export async function press(opts: PressOptions): Promise<void> {
  const normalized = normalizePressInput(opts)
  const count = normalized.count
  const keycode = KEY_MAP[normalized.key.toLowerCase()] ?? normalized.key

  await withKeyboardDevice(async () => {
    for (let i = 0; i < count; i += 1) {
      await execWinfo(`-keygen --name=${quoteName(keycode)}`)

      if (opts.delayMs && i < count - 1) {
        await sleep(opts.delayMs)
      }
    }
  })
}
