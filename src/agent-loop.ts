import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { click, mouseMove, scroll } from './input'
import { press, typeText } from './keyboard'
import { getDisplayInfo, getWindowContext, screenshot } from './screenshot'
import { ProviderName, AgentOptions, Point } from './types'
import { mapPointFromCoordMap } from './index'
import { createProvider } from './providers'
import { ComputerUseAction } from './providers/base'
import { setDeviceSerial } from './transport'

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

function getActionDelay(actionType: string): number {
  switch (actionType) {
    case 'left_click':
    case 'right_click':
    case 'double_click':
      return 800
    case 'key':
      return 120
    case 'screenshot':
      return 0
    default:
      return 250
  }
}

async function delay(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

function normalizeActionType(type: string): string {
  switch (type) {
    case 'click':
    case 'left_click':
      return 'left_click'
    case 'move':
    case 'mouse_move':
      return 'mouse_move'
    case 'input_text':
    case 'type':
      return 'type'
    case 'keypress':
    case 'key':
      return 'key'
    default:
      return type
  }
}

function formatWindowContext(context: { foreground: string; fullscreenApp: boolean; windows: string[] }): string {
  const otherWindows = context.windows.join(', ') || 'none'
  return `Current foreground app: ${context.foreground}\nFullscreen: ${context.fullscreenApp}\nOther windows: ${otherWindows}`
}

function formatActionLog(turn: number, providerName: string, action: ComputerUseAction): string {
  const actionType = normalizeActionType(action.type)

  switch (actionType) {
    case 'left_click':
    case 'right_click':
    case 'double_click':
      return `[turn ${turn}] provider=${providerName} action=${actionType} coordinate=${JSON.stringify(action.coordinate ?? [])}`
    case 'key':
      return `[turn ${turn}] provider=${providerName} action=key text=${action.key ?? ''}`
    case 'scroll':
      return `[turn ${turn}] provider=${providerName} action=scroll direction=${action.scroll_direction ?? 'down'} amount=${action.scroll_amount ?? 1}`
    case 'screenshot':
      return `[turn ${turn}] provider=${providerName} action=screenshot`
    default:
      return `[turn ${turn}] provider=${providerName} action=${actionType}`
  }
}

type ActionSignature = {
  type: string
  coordinate?: string
}

function isRepeatableClickAction(actionType: string): boolean {
  return actionType === 'left_click' || actionType === 'right_click' || actionType === 'double_click'
}

function isInfiniteActionLoop(lastActions: ActionSignature[]): boolean {
  return lastActions.length === 3 && lastActions.every((action) =>
    action.type === lastActions[0].type && action.coordinate === lastActions[0].coordinate
  )
}

function removeImagesFromHistory(messages: any[]): void {
  for (const msg of messages) {
    if (!Array.isArray(msg.content)) {
      continue
    }

    msg.content = msg.content.filter((block: any) => block.type !== 'image')

    for (const block of msg.content) {
      if (block.type === 'tool_result' && Array.isArray(block.content)) {
        block.content = block.content.filter((contentBlock: any) => contentBlock.type !== 'image')
      }
    }
  }
}

export async function runAgent(task: string, options?: AgentOptions): Promise<void> {
  setDeviceSerial(options?.deviceSerial)
  const providerName = getProviderName(options)
  const provider = createProvider(providerName)
  const isAnthropic = provider.name === 'anthropic'
  const detectedDisplay = await getDisplayInfo()
  const displayWidth = detectedDisplay.width || getDisplayWidth()
  const displayHeight = detectedDisplay.height || getDisplayHeight()
  const maxTurns = options?.maxTurns ?? 30
  const screenshotMaxEdge = options?.screenshotMaxEdge ?? 800
  const messages: any[] = []
  const lastActions: ActionSignature[] = []
  let currentScreenshotPath = path.resolve('/tmp/tizen-agent-init.png')

  for (let turn = 1; turn <= maxTurns; turn += 1) {
    const windowContext = await getWindowContext()
    const contextText = formatWindowContext(windowContext)
    const screenshotPath = turn === 1
      ? currentScreenshotPath
      : path.resolve(`/tmp/tizen-agent-turn-${turn}.png`)
    const currentScreenshot = await screenshot({ path: screenshotPath, maxEdge: screenshotMaxEdge })
    const screenshotBase64 = await toBase64(currentScreenshot.path)

    if (isAnthropic) {
      if (turn === 1) {
        messages.push({
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: 'image/png',
                data: screenshotBase64
              }
            },
            {
              type: 'text',
              text: `${contextText}\nTask: ${task}`
            }
          ]
        })
      }
    } else {
      messages.push({
        role: 'user',
        content: `현재 화면 컨텍스트:\n${contextText}\n\n작업: ${task}`
      })
    }

    const response = await provider.sendMessage(
      messages,
      screenshotBase64,
      displayWidth,
      displayHeight,
      task
    )

    if (response.text) {
      console.log(response.text)
    }

    if (isAnthropic && response.assistantMessage) {
      messages.push(response.assistantMessage)
    }

    if (response.stopReason === 'end_turn') {
      break
    }

    for (const action of response.actions) {
      const actionType = normalizeActionType(action.type)
      console.log(formatActionLog(turn, provider.name, action))
      await executeAction(action, currentScreenshot.coordMap, screenshotMaxEdge)
      await delay(getActionDelay(actionType))

      if (isRepeatableClickAction(actionType)) {
        lastActions.push({
          type: actionType,
          coordinate: JSON.stringify(action.coordinate ?? [])
        })

        if (lastActions.length > 3) {
          lastActions.shift()
        }

        if (isInfiniteActionLoop(lastActions)) {
          console.warn('[agent] 무한 루프 감지 — 같은 액션 3회 반복, 중단합니다')
          return
        }
      } else {
        lastActions.length = 0
      }

      currentScreenshotPath = path.resolve(`/tmp/tizen-agent-turn-${turn}.png`)
      const actionScreenshot = await screenshot({ path: currentScreenshotPath, maxEdge: screenshotMaxEdge })

      if (isAnthropic && action.toolUseId) {
        removeImagesFromHistory(messages)
        messages.push({
          role: 'user',
          content: [
            {
              type: 'tool_result',
              tool_use_id: action.toolUseId,
              content: [
                {
                  type: 'image',
                  source: {
                    type: 'base64',
                    media_type: 'image/png',
                    data: await toBase64(actionScreenshot.path)
                  }
                }
              ]
            }
          ]
        })
      }
    }

    if (!isAnthropic) {
      messages.push({
        role: 'assistant',
        content: response.text || response.actions.map((action) => action.type).join(', ')
      })
    }
  }
}

async function executeAction(action: ComputerUseAction, coordMap: string, screenshotMaxEdge: number): Promise<void> {
  const actionType = normalizeActionType(action.type)
  const point = toPoint(action.coordinate)
  const mappedPoint = point ? mapPointFromCoordMap(point, coordMap) : undefined

  switch (actionType) {
    case 'done':
      return
    case 'screenshot':
      await screenshot({
        path: path.resolve('/tmp/tizen-agent-action-screenshot.png'),
        maxEdge: screenshotMaxEdge
      })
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
