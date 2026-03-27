export interface Point {
  x: number
  y: number
}

export type Button = 'left' | 'right' | 'middle'
export type ScrollDirection = 'up' | 'down' | 'left' | 'right'

export interface CoordMap {
  captureX: number
  captureY: number
  captureWidth: number
  captureHeight: number
  imageWidth: number
  imageHeight: number
}

export interface ScreenshotResult {
  path: string
  coordMap: string
  width: number
  height: number
}

export interface WindowContext {
  foreground: string
  windows: string[]
  fullscreenApp: boolean
}

export interface ClickOptions {
  point: Point
  button?: Button
  count?: number
}

export interface ScrollOptions {
  direction: ScrollDirection
  amount: number
  at?: Point
}

export interface TypeOptions {
  text: string
  delayMs?: number
}

export interface PressOptions {
  key: string
  count?: number
  delayMs?: number
}

export interface ScreenshotOptions {
  path: string
  maxEdge?: number
}

// Provider 추상화용 타입
export type ProviderName = 'anthropic' | 'openai' | 'gemini'

export interface AgentOptions {
  maxTurns?: number
  provider?: ProviderName
  screenshotMaxEdge?: number
  deviceSerial?: string
}
