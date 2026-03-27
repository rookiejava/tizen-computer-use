import Anthropic from '@anthropic-ai/sdk'
import { AIProvider, ComputerUseAction, ProviderResponse } from './base'

type AnthropicContentBlock = {
  id?: string
  type?: string
  text?: string
  name?: string
  input?: Record<string, unknown>
}

export class AnthropicProvider implements AIProvider {
  public readonly name = 'anthropic'

  private readonly client: Anthropic

  constructor() {
    const apiKey = process.env.ANTHROPIC_API_KEY

    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY is required for Anthropic provider')
    }

    this.client = new Anthropic({ apiKey })
  }

  async sendMessage(
    messages: any[],
    _screenshotBase64: string,
    displayWidth: number,
    displayHeight: number,
    _task: string
  ): Promise<ProviderResponse> {
    const model = process.env.ANTHROPIC_MODEL ?? 'claude-haiku-4-5-20251001'
    const computerUse = getComputerUseVersion(model)
    const response = await this.client.beta.messages.create({
      model,
      max_tokens: 1024,
      system: 'You are controlling a Tizen TV/IoT device. Be concise. Do not describe the screen unless explicitly asked. Execute actions silently and efficiently. If you have already clicked a button and the screen has changed, do not click the same button again. If an app appears to be launching or has launched, proceed to the next step. If you see the same screen after an action, try a different approach instead of repeating.',
      betas: [computerUse.beta],
      tools: [
        {
          type: computerUse.toolType,
          name: 'computer',
          display_width_px: displayWidth,
          display_height_px: displayHeight,
          display_number: 1
        }
      ],
      messages
    } as any)

    const content = (response.content ?? []) as AnthropicContentBlock[]
    const actions: ComputerUseAction[] = []
    const textBlocks: string[] = []

    for (const block of content) {
      if (block.type === 'text' && block.text) {
        textBlocks.push(block.text)
      }

      if (block.type === 'tool_use' && block.name === 'computer') {
        if (block.input?.action === 'key') {
          console.warn(`[anthropic] key tool_use payload: ${JSON.stringify(block.input)}`)
        }
        actions.push(this.mapToolUse(block.input ?? {}, block.id))
      }
    }

    return {
      actions,
      assistantMessage: {
        role: 'assistant',
        content
      },
      text: textBlocks.join('\n').trim(),
      stopReason: response.stop_reason === 'tool_use'
        ? 'tool_use'
        : response.stop_reason === 'end_turn'
          ? 'end_turn'
          : 'other'
    }
  }

  private mapToolUse(input: Record<string, unknown>, toolUseId?: string): ComputerUseAction {
    const action = String(input.action ?? '')
    const coordinate = Array.isArray(input.coordinate)
      ? input.coordinate.filter((value): value is number => typeof value === 'number')
      : undefined
    const key = typeof input.key === 'string'
      ? input.key
      : action === 'key' && typeof input.text === 'string'
        ? input.text
        : undefined

    return {
      type: action,
      toolUseId,
      coordinate,
      text: typeof input.text === 'string' ? input.text : undefined,
      key,
      scroll_direction: typeof input.scroll_direction === 'string' ? input.scroll_direction : undefined,
      scroll_amount: typeof input.scroll_amount === 'number' ? input.scroll_amount : undefined
    }
  }
}

function getComputerUseVersion(model: string): { beta: string; toolType: 'computer_20250124' | 'computer_20251124' } {
  const normalized = model.toLowerCase()

  if (
    normalized.includes('claude-opus-4-6')
    || normalized.includes('claude-sonnet-4-6')
    || normalized.includes('claude-opus-4-5')
  ) {
    return {
      beta: 'computer-use-2025-11-24',
      toolType: 'computer_20251124'
    }
  }

  return {
    beta: 'computer-use-2025-01-24',
    toolType: 'computer_20250124'
  }
}
