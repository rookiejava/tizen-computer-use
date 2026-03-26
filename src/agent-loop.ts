import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { click, mouseMove, scroll } from './input'
import { press, typeText } from './keyboard'
import { screenshot } from './screenshot'
import { ProviderName, AgentOptions, Point } from './types'
import { mapPointFromCoordMap } from './index'
import { createProvider } from './providers'
import { ComputerUseAction } from './providers/base'

function getDisplayWidth(): number {
  return Number(process.env.TIZEN_DISPLAY_WIDTH ?? '1920')
}

function getDisplayHeight(): number {
  return Number(process.env.TIZEN_DISPLAY_HEIGHT ?? '1080')
}

function getProviderName(options?: AgentOptions): ProviderName {
  return options?.provider ?? (process.env.AI_PROVIDER as ProviderName | undefined) ?? 'anthropic'
}

function toPoint(coordinate?: number[]): Point | undefined {
  if (!coordinate || coordinate.length < 2) {
    return undefined
  }

  return { x: coordinate[0], y: coordinate[1] }
}

async function toBase64(filePath: string): Promise<string> {
  const buffer = await readFile(filePath)
  return buffer.toString('base64')
}

export async function runAgent(task: string, options?: AgentOptions): Promise<void> {
  const providerName = getProviderName(options)
  const provider = createProvider(providerName)
  const displayWidth = getDisplayWidth()
  const displayHeight = getDisplayHeight()
  const maxTurns = options?.maxTurns ?? 30
  const messages: any[] = [
    {
      role: 'user',
      content: `Task: ${task}`
    }
  ]

  let currentScreenshot = await screenshot({ path: path.resolve('/tmp/tizen-agent-init.png') })

  for (let turn = 1; turn <= maxTurns; turn += 1) {
    const response = await provider.sendMessage(
      messages,
      await toBase64(currentScreenshot.path),
      displayWidth,
      displayHeight
    )

    if (response.text) {
      console.log(response.text)
    }

    console.log(`[turn ${turn}] provider=${provider.name} actions=${response.actions.map((action) => action.type).join(', ') || 'none'}`)

    if (response.stopReason === 'end_turn') {
      break
    }

    for (const action of response.actions) {
      await executeAction(action, currentScreenshot.coordMap)
      currentScreenshot = await screenshot({ path: path.resolve(`/tmp/tizen-agent-turn-${turn}.png`) })
    }

    messages.push({
      role: 'assistant',
      content: response.text || response.actions.map((action) => action.type).join(', ')
    })
  }
}

async function executeAction(action: ComputerUseAction, coordMap: string): Promise<void> {
  const point = toPoint(action.coordinate)
  const mappedPoint = point ? mapPointFromCoordMap(point, coordMap) : undefined

  switch (action.type) {
    case 'screenshot':
      await screenshot({ path: path.resolve('/tmp/tizen-agent-action-screenshot.png') })
      break
    case 'left_click':
      if (!mappedPoint) {
        throw new Error('left_click action requires coordinate')
      }
      await click({ point: mappedPoint, button: 'left', count: 1 })
      break
    case 'right_click':
      if (!mappedPoint) {
        throw new Error('right_click action requires coordinate')
      }
      await click({ point: mappedPoint, button: 'right', count: 1 })
      break
    case 'double_click':
      if (!mappedPoint) {
        throw new Error('double_click action requires coordinate')
      }
      await click({ point: mappedPoint, button: 'left', count: 2 })
      break
    case 'mouse_move':
      if (!mappedPoint) {
        throw new Error('mouse_move action requires coordinate')
      }
      await mouseMove(mappedPoint)
      break
    case 'type':
      await typeText({ text: action.text ?? '' })
      break
    case 'key':
      await press({ key: action.key ?? '' })
      break
    case 'scroll':
      await scroll({
        direction: (action.scroll_direction as 'up' | 'down' | 'left' | 'right' | undefined) ?? 'down',
        amount: action.scroll_amount ?? 1,
        at: mappedPoint
      })
      break
    default:
      throw new Error(`Unsupported action type: ${action.type}`)
  }
}
