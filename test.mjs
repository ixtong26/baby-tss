import { spawn } from 'node:child_process'
import { once } from 'node:events'
import net from 'node:net'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const root = process.cwd()
const authPort = 8788
const webPort = 4173
const children = []

function portInUse(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: '127.0.0.1', port })
    socket.once('connect', () => { socket.destroy(); resolve(true) })
    socket.once('error', () => resolve(false))
  })
}

async function waitFor(url) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1000) })
      if (response.ok) return
    } catch {}
    await delay(100)
  }
  throw new Error(`Timed out waiting for ${url}`)
}

async function stopChild(child) {
  if (!child || child.exitCode !== null) return
  child.kill()
  await Promise.race([once(child, 'exit'), delay(2000)])
  if (child.exitCode === null) child.kill('SIGKILL')
}

async function cleanup() {
  await Promise.all(children.map(stopChild))
}

process.on('SIGINT', async () => { await cleanup(); process.exit(130) })
process.on('SIGTERM', async () => { await cleanup(); process.exit(143) })

let exitCode = 1
try {
  if (await portInUse(authPort) || await portInUse(webPort)) throw new Error('Test ports 4173 or 8788 are already in use')

  const auth = spawn(process.execPath, ['--env-file-if-exists=.env', 'server/auth-server.mjs'], {
    cwd: root,
    env: { ...process.env, APP_ORIGIN: `http://127.0.0.1:${webPort}`, AUTH_PORT: String(authPort), AUTH_DATA_DIR: 'server/data/test' },
    stdio: 'inherit',
  })
  const web = spawn(process.execPath, [path.join('node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(webPort)], {
    cwd: root,
    env: { ...process.env, AUTH_PORT: String(authPort) },
    stdio: 'inherit',
  })
  children.push(auth, web)

  await Promise.all([
    waitFor(`http://127.0.0.1:${authPort}/api/health`),
    waitFor(`http://127.0.0.1:${webPort}/`),
  ])

  const runner = spawn(process.execPath, [path.join('node_modules', '@playwright', 'test', 'cli.js'), 'test', ...process.argv.slice(2)], {
    cwd: root,
    stdio: 'inherit',
  })
  children.push(runner)
  const [code] = await once(runner, 'exit')
  exitCode = code ?? 1
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
} finally {
  await cleanup()
}

process.exit(exitCode)
