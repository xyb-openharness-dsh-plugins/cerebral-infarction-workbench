import Schema from '@deepseek-ai/schemastery'
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Workbench } from './workbench.js'
import { createHandler } from './server.js'
import { version, displayVersion, build as buildDate } from '../lib/version.js'

export { Workbench } from './workbench.js'
export { createHandler, resolveStatic, injectTokens, serveStandalone } from './server.js'

export const name = 'cerebral-infarction-workbench-main'
export const inject = ['webServer', 'connection']
export const Config = Schema.object({ root: Schema.string().required() })

const HERE = dirname(fileURLToPath(import.meta.url))
export const PUBLIC_DIR = join(HERE, '..', 'public')
const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const PREFIX = '/api/cerebral-infarction-workbench'
const UI_PREFIX = '/cerebral-infarction-workbench'
const PRIMER = JSON.parse(readFileSync(new URL('../research/disease-primer.json', import.meta.url), 'utf8'))

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(body))
}

export function uiReady() {
  return existsSync(join(PUBLIC_DIR, 'index.html'))
}

export function apply(ctx, config = {}) {
  if (!ctx.webServer?.register) throw new Error('Desktop webServer.register is unavailable')
  if (!config?.root) throw new Error('Workbench config.root must be provided by dshHomePath')
  const workbench = new Workbench({ configRoot: config.root })
  const inner = createHandler({
    apiBase: PREFIX,
    publicDir: PUBLIC_DIR,
    workbench,
    primer: PRIMER,
    version: manifest.version || version,
    displayVersion: displayVersion || `v${manifest.version}`,
    buildDate,
  })
  const auth = (req, res) => {
    if (typeof ctx.connection?.requestRejection !== 'function') {
      sendJson(res, 503, { error: 'connection authentication capability unavailable' }); return false
    }
    const rejection = ctx.connection.requestRejection(req)
    if (rejection !== undefined) { sendJson(res, rejection, { error: 'Authentication required' }); return false }
    return true
  }
  const guarded = async (req, res) => {
    if (!auth(req, res)) return
    return inner(req, res)
  }
  const exactPaths = [
    `${PREFIX}/health`,
    `${PREFIX}/primer`,
    `${PREFIX}/bootstrap`,
    `${PREFIX}/root`,
    `${PREFIX}/files`,
    `${PREFIX}/subjects`,
    `${PREFIX}/acute-events`,
    `${PREFIX}/documents`,
    `${PREFIX}/questions`,
    `${PREFIX}/records`,
    `${PREFIX}/emergency-hospitals`,
    `${PREFIX}/unified-scores`,
  ]
  ctx.effect(() => {
    const cleanups = [
      ...exactPaths.map((path) => ctx.webServer.register({ kind: 'exact', path, handler: guarded })),
      ctx.webServer.register({ kind: 'prefix', path: `${PREFIX}/ui`, handler: guarded }),
      ctx.webServer.register({ kind: 'prefix', path: UI_PREFIX, handler: guarded }),
    ]
    return () => { for (const cleanup of cleanups) if (typeof cleanup === 'function') cleanup(); workbench.close() }
  }, 'cerebral-infarction-workbench service')
}
