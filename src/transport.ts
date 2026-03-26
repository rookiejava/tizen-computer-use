import { exec } from 'node:child_process'
import { promisify } from 'node:util'

const execAsync = promisify(exec)
let isRoot = false

async function run(command: string): Promise<string> {
  try {
    const { stdout } = await execAsync(command)
    return stdout.trim()
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const stderr = typeof error === 'object' && error !== null && 'stderr' in error
      ? String((error as { stderr?: unknown }).stderr ?? '')
      : ''
    throw new Error(`${message}${stderr ? `\n${stderr}` : ''}`.trim())
  }
}

export async function ensureRoot(): Promise<void> {
  if (isRoot) {
    return
  }

  try {
    await run('sdb root on')
    isRoot = true
    console.log('[transport] sdb root on succeeded')
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`[transport] sdb root on failed: ${message}`)
    throw error
  }
}

export async function execSdb(
  shellCmd: string,
  opts: { rootRequired?: boolean } = {}
): Promise<string> {
  if (opts.rootRequired) {
    await ensureRoot()
  }

  return run(`sdb shell ${shellCmd}`)
}

export async function execWinfo(
  args: string,
  opts: { rootRequired?: boolean } = {}
): Promise<string> {
  const rootRequired = opts.rootRequired ?? true

  if (rootRequired) {
    await ensureRoot()
  }

  return run(`sdb shell winfo ${args}`)
}

export async function pullFile(devicePath: string, localPath: string): Promise<void> {
  await run(`sdb pull ${devicePath} ${localPath}`)
}

export async function pushFile(localPath: string, devicePath: string): Promise<void> {
  await run(`sdb push ${localPath} ${devicePath}`)
}
