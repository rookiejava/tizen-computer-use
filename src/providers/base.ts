export interface ComputerUseAction {
  type: string
  toolUseId?: string
  coordinate?: number[]
  text?: string
  key?: string
  scroll_direction?: string
  scroll_amount?: number
}

export interface ProviderResponse {
  actions: ComputerUseAction[]
  assistantMessage?: any
  text: string
  stopReason: 'end_turn' | 'tool_use' | 'other'
}

export interface AIProvider {
  name: string
  sendMessage(
    messages: any[],
    screenshotBase64: string,
    displayWidth: number,
    displayHeight: number,
    task: string
  ): Promise<ProviderResponse>
}
