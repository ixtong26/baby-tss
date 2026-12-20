import { spawn } from 'node:child_process'
import path from 'node:path'

const root = process.cwd()
const children = [
  spawn(process.execPath, ['--env-file-if-exists=.env', 'server/auth-server.mjs'], { cwd: root, stdio: 'inherit' }),
  spawn(process.execPath, [path.join('node_modules', 'vite', 'bin', 'vite.js'), '--host', '127.0.0.1'], { cwd: root, stdio: 'inherit' }),
]

let closing = false
const close = (code = 0) => {
  if (closing) return
  closing = true
  for (const child of children) child.kill()
  process.exit(code)
}

for (const child of children) child.on('exit', (code) => { if (!closing && code) close(code) })
process.on('SIGINT', () => close())
process.on('SIGTERM', () => close())
