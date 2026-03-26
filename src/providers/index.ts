import { ProviderName } from '../types'
import { AIProvider } from './base'
import { AnthropicProvider } from './anthropic'
import { OpenAIProvider } from './openai'

export function createProvider(name: ProviderName): AIProvider {
  switch (name) {
    case 'anthropic':
      return new AnthropicProvider()
    case 'openai':
      return new OpenAIProvider()
    default:
      throw new Error(`Unknown provider: ${name}`)
  }
}
