import { GoogleGenerativeAI } from '@google/generative-ai'
import { AIProvider, ComputerUseAction, ProviderResponse } from './base'

interface GeminiAction extends ComputerUseAction {
  message?: string
}

export class GeminiProvider implements AIProvider {
  public readonly name = 'gemini'

  private readonly client: GoogleGenerativeAI

  private readonly modelName: string

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY

    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is required for Gemini provider')
    }

    this.client = new GoogleGenerativeAI(apiKey)
    this.modelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
    console.log(`[gemini] using model: ${this.modelName}`)
  }

  async sendMessage(
    messages: any[],
    screenshotBase64: string,
    displayWidth: number,
    displayHeight: number,
    task: string
  ): Promise<ProviderResponse> {
    const model = this.client.getGenerativeModel({
      model: this.modelName,
      systemInstruction: buildSystemPrompt(displayWidth, displayHeight)
    })

    const latestWindowContext = extractLatestWindowContext(messages)
    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: 'image/png',
                data: screenshotBase64
              }
            },
            {
              text: `Window context:\n${latestWindowContext}\n\nTask: ${task}`
            }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: 'application/json'
      }
    })

    const rawText = result.response.text().trim()
    const actions = parseActions(rawText)
    const doneAction = actions.find((action) => action.type === 'done')

    return {
      actions,
      text: doneAction?.message ?? '',
      stopReason: doneAction ? 'end_turn' : 'tool_use'
    }
  }
}

function buildSystemPrompt(displayWidth: number, displayHeight: number): string {
  return `You are an AI agent controlling a Tizen TV/IoT device.
You will receive a screenshot of the current screen and a task to perform.
Respond with a JSON array of actions to execute. Each action must follow one of these formats:

{ "type": "left_click", "coordinate": [x, y] }
{ "type": "double_click", "coordinate": [x, y] }
{ "type": "right_click", "coordinate": [x, y] }
{ "type": "mouse_move", "coordinate": [x, y] }
{ "type": "scroll", "coordinate": [x, y], "scroll_direction": "up"|"down"|"left"|"right", "scroll_amount": n }
{ "type": "key", "key": "keyname" }
{ "type": "type", "text": "text to type" }
{ "type": "screenshot" }
{ "type": "done", "message": "completion message" }

Display resolution: ${displayWidth}x${displayHeight}
Respond with ONLY a valid JSON array. No explanation, no markdown, no code fences.`
}

function extractLatestWindowContext(messages: any[]): string {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const content = typeof messages[i]?.content === 'string' ? messages[i].content : ''
    const match = content.match(/현재 화면 컨텍스트:\n([\s\S]*?)\n\n작업:/)

    if (match?.[1]) {
      return match[1].trim()
    }
  }

  return 'Unknown'
}

function parseActions(rawText: string): GeminiAction[] {
  try {
    const parsed = JSON.parse(rawText)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    console.error('[gemini] Failed to parse actions JSON:')
    console.error(rawText)
    return []
  }
}
