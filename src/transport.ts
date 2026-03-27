import { exec } from 'node:child_process'
import { promisify } from 'node:util'

const execAsync = promisify(exec)
let selectedDeviceSerial: string | null = null
const rootedSerials = new Set<string>()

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

function quoteArg(value: string): string {
  return JSON.stringify(value)
}

export function setDeviceSerial(serial?: string): void {
  selectedDeviceSerial = serial?.trim() || null
}

async function getConnectedDeviceSerials(): Promise<string[]> {
  const output = await run('sdb devices')

  return output
    .split('\n')
    .slice(1)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split(/\s+/))
    .filter((columns) => columns.length >= 2 && columns[1] === 'device')
    .map((columns) => columns[0])
}

async function resolveDeviceSerial(): Promise<string | null> {
  const serialFromEnv = process.env.TIZEN_DEVICE_SERIAL?.trim()

  if (serialFromEnv) {
    return serialFromEnv
  }

  if (selectedDeviceSerial) {
    return selectedDeviceSerial
  }

  const devices = await getConnectedDeviceSerials()

  if (devices.length === 0) {
    throw new Error('No connected Tizen devices found via sdb')
  }

  if (devices.length > 1) {
    throw new Error(`Multiple Tizen devices detected. Use --device or TIZEN_DEVICE_SERIAL. Connected devices: ${devices.join(', ')}`)
  }

  selectedDeviceSerial = devices[0]
  return selectedDeviceSerial
}

async function getSdbPrefix(): Promise<string> {
  const serial = await resolveDeviceSerial()
  return serial ? `sdb -s ${quoteArg(serial)}` : 'sdb'
}

export async function ensureRoot(): Promise<void> {
  const serial = await resolveDeviceSerial()
  const rootKey = serial ?? '__default__'

  if (rootedSerials.has(rootKey)) {
    return
  }

  try {
    await run(`${await getSdbPrefix()} root on`)
    rootedSerials.add(rootKey)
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

  return run(`${await getSdbPrefix()} shell ${shellCmd}`)
}

export async function execWinfo(
  args: string,
  opts: { rootRequired?: boolean } = {}
): Promise<string> {
  const rootRequired = opts.rootRequired ?? true

  if (rootRequired) {
    await ensureRoot()
  }

  return run(`${await getSdbPrefix()} shell winfo ${args}`)
}

export async function pullFile(devicePath: string, localPath: string): Promise<void> {
  await run(`${await getSdbPrefix()} pull ${devicePath} ${localPath}`)
}

export async function pushFile(localPath: string, devicePath: string): Promise<void> {
  await run(`${await getSdbPrefix()} push ${localPath} ${devicePath}`)
}
