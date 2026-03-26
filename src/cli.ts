#!/usr/bin/env node

import dotenv from 'dotenv'
import { Command } from 'commander'
import { runAgent } from './agent-loop'
import { click, scroll } from './input'
import { press, typeText } from './keyboard'
import { screenshot } from './screenshot'
import { Point, ProviderName, ScrollDirection } from './types'

dotenv.config({ quiet: true })

const program = new Command()

program
  .name('tizen-cu')
  .description('Tizen computer use CLI')

program
  .command('screenshot')
  .option('--output <path>', 'output file path', './screenshot.png')
  .option('--max-edge <number>', 'longest screenshot edge in pixels', '1568')
  .option('--json', 'print json output', false)
  .action(async (options: { output: string; maxEdge: string; json: boolean }) => {
    try {
      const result = await screenshot({
        path: options.output,
        maxEdge: Number(options.maxEdge)
      })
      if (options.json) {
        console.log(JSON.stringify(result, null, 2))
      } else {
        console.log(result.path)
      }
    } catch (error) {
      handleError(error)
    }
  })

program
  .command('click')
  .argument('<x>')
  .argument('<y>')
  .option('--button <button>', 'left|right|middle', 'left')
  .option('--count <n>', 'repeat count', '1')
  .action(async (x: string, y: string, options: { button: 'left' | 'right' | 'middle'; count: string }) => {
    try {
      await click({
        point: { x: Number(x), y: Number(y) },
        button: options.button,
        count: Number(options.count)
      })
    } catch (error) {
      handleError(error)
    }
  })

program
  .command('type')
  .argument('<text>')
  .action(async (text: string) => {
    try {
      await typeText({ text })
    } catch (error) {
      handleError(error)
    }
  })

program
  .command('press')
  .argument('<key>')
  .option('--count <n>', 'repeat count', '1')
  .action(async (key: string, options: { count: string }) => {
    try {
      await press({ key, count: Number(options.count) })
    } catch (error) {
      handleError(error)
    }
  })

program
  .command('scroll')
  .argument('<direction>')
  .option('--amount <n>', 'scroll amount', '3')
  .option('--x <n>')
  .option('--y <n>')
  .action(async (
    direction: ScrollDirection,
    options: { amount: string; x?: string; y?: string }
  ) => {
    try {
      const at: Point | undefined = options.x !== undefined && options.y !== undefined
        ? { x: Number(options.x), y: Number(options.y) }
        : undefined

      await scroll({
        direction,
        amount: Number(options.amount),
        at
      })
    } catch (error) {
      handleError(error)
    }
  })

program
  .command('agent')
  .argument('<task>')
  .option('--max-turns <n>', 'maximum turns', '30')
  .option('--provider <provider>', 'anthropic|openai|gemini')
  .option('--screenshot-quality <number>', 'longest screenshot edge in pixels', '800')
  .action(async (
    task: string,
    options: { maxTurns: string; provider?: ProviderName; screenshotQuality: string }
  ) => {
    try {
      await runAgent(task, {
        maxTurns: Number(options.maxTurns),
        provider: options.provider,
        screenshotMaxEdge: Number(options.screenshotQuality)
      })
    } catch (error) {
      handleError(error)
    }
  })

program.parseAsync(process.argv).catch(handleError)

function handleError(error: unknown): never {
  const message = error instanceof Error ? error.message : String(error)
  console.error(message)
  process.exit(1)
}
