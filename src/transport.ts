import { exec } from 'node:child_process'
import { promisify } from 'node:util'

const execAsync = promisify(exec)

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

export async function execSdb(shellCmd: string): Promise<string> {
  return run(`sdb shell ${shellCmd}`)
}

export async function pullFile(devicePath: string, localPath: string): Promise<void> {
  await run(`sdb pull ${devicePath} ${localPath}`)
}

export async function pushFile(localPath: string, devicePath: string): Promise<void> {
  await run(`sdb push ${localPath} ${devicePath}`)
}
