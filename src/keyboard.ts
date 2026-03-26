import { execSdb } from './transport'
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

export async function typeText(opts: TypeOptions): Promise<void> {
  const words = opts.text.split(/\s+/).filter(Boolean)

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i].replace(/"/g, '\\"')
    await execSdb(`input text "${word}"`)

    if (opts.delayMs && i < words.length - 1) {
      await sleep(opts.delayMs)
    }
  }
}

export async function press(opts: PressOptions): Promise<void> {
  const count = opts.count ?? 1
  const keycode = KEY_MAP[opts.key.toLowerCase()] ?? opts.key

  for (let i = 0; i < count; i += 1) {
    await execSdb(`input keyevent "${keycode}"`)

    if (opts.delayMs && i < count - 1) {
      await sleep(opts.delayMs)
    }
  }
}
