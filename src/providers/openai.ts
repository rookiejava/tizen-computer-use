import OpenAI from 'openai'
import { AIProvider, ComputerUseAction, ProviderResponse } from './base'

type OpenAIOutputItem = {
  type?: string
  text?: string
  action?: {
    type?: string
    x?: number
    y?: number
    text?: string
    key?: string
    scroll_direction?: string
    scroll_amount?: number
  }
}

export class OpenAIProvider implements AIProvider {
  public readonly name = 'openai'

  private readonly client: OpenAI

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY

    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is required for OpenAI provider')
    }

    this.client = new OpenAI({ apiKey })
  }

  async sendMessage(
    messages: any[],
    screenshotBase64: string,
    displayWidth: number,
    displayHeight: number,
    _task: string
  ): Promise<ProviderResponse> {
    const response = await this.client.responses.create({
      model: 'computer-use-preview',
      tools: [{ type: 'computer_use_preview' }],
      input: [
        ...messages,
        {
          role: 'user',
          content: [
            {
              type: 'input_image',
              image_base64: screenshotBase64
            },
            {
              type: 'input_text',
              text: `Display size: ${displayWidth}x${displayHeight}`
            }
          ]
        }
      ]
    } as any)

    const outputs = (response.output ?? []) as OpenAIOutputItem[]
    const actions: ComputerUseAction[] = []
    const texts: string[] = []

    for (const item of outputs) {
      if (item.type === 'message' && item.text) {
        texts.push(item.text)
      }

      if (item.type === 'computer_call' || item.type === 'tool_call') {
        const action = item.action

        if (action?.type) {
          actions.push({
            type: action.type,
            coordinate: typeof action.x === 'number' && typeof action.y === 'number'
              ? [action.x, action.y]
              : undefined,
            text: action.text,
            key: action.key,
            scroll_direction: action.scroll_direction,
            scroll_amount: action.scroll_amount
          })
        }
      }
    }

    return {
      actions,
      text: texts.join('\n').trim(),
      stopReason: actions.length > 0 ? 'tool_use' : 'end_turn'
    }
  }
}
