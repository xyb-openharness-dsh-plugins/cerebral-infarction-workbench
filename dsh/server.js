/**
 * HTTP 层（脑梗死工作台 v0.2.0）：REST API + public/ 静态资源 + 路径穿越拦截 + 运行时令牌注入。
 */
import { readFileSync, existsSync, realpathSync, statSync } from 'node:fs'
import { extname, normalize, relative, resolve, sep } from 'node:path'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
}

export function resolveStatic(root, urlPath) {
  const clean = decodeURIComponent(String(urlPath).split('?')[0].split('#')[0])
  if (clean.includes('\0')) return null
  const rel = normalize(clean).replace(/^([/\\])+/, '')
  if (rel.split(/[/\\]/).includes('..')) return null
  const abs = resolve(root, rel === '' ? 'index.html' : rel)
  const rootReal = realpathSync(root)
  let absReal
  try { absReal = realpathSync(abs) } catch { return null }
  const r = relative(rootReal, absReal)
  if (r === '' || r.startsWith('..' + sep) || r === '..' || r.startsWith(sep)) return null
  try { if (!statSync(absReal).isFile()) return null } catch { return null }
  return absReal
}

export function contentType(file) {
  return MIME[extname(file).toLowerCase()] || 'application/octet-stream'
}

export function injectTokens(text, { apiBase = '', version = '', displayVersion = '', buildDate = '' } = {}) {
  return text
    .replace(/__API_BASE__/g, apiBase)
    .replace(/__VERSION_DISPLAY__/g, displayVersion)
    .replace(/__VERSION__/g, version)
    .replace(/__BUILD_DATE__/g, buildDate)
}

const UI_MOUNTS = [
  '/api/cerebral-infarction-workbench/ui',
  '/cerebral-infarction-workbench/ui',
  '/api/cerebral-infarction-workbench',
  '/cerebral-infarction-workbench',
]
const SORTED_UI_MOUNTS = [...UI_MOUNTS].sort((a, b) => b.length - a.length)

function stripMount(pathname) {
  let out = pathname
  for (const m of SORTED_UI_MOUNTS) {
    if (out === m) { out = '/'; break }
    if (out.startsWith(m + '/')) { out = out.slice(m.length); break }
  }
  if (out === '/ui') return '/'
  if (out.startsWith('/ui/')) return out.slice(3)
  return out
}

function readJsonBody(req, limitBytes = 256 * 1024) {
  return new Promise((resolveBody, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limitBytes) {
        reject(Object.assign(new Error('请求体超过上限'), { status: 413 }))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (!size) return resolveBody({})
      try { resolveBody(JSON.parse(Buffer.concat(chunks).toString('utf8'))) }
      catch { reject(Object.assign(new Error('JSON格式无效'), { status: 400 })) }
    })
    req.on('error', reject)
  })
}

export function createHandler({ apiBase = '/api/cerebral-infarction-workbench', publicDir, workbench, primer, version = '0.2.0', displayVersion = 'v0.2.0', buildDate = '' }) {
  const sendJson = (res, status, body) => {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
    res.end(JSON.stringify(body))
  }

  return async function handle(req, res) {
    let url
    try { url = new URL(req.url, 'http://localhost') } catch { return sendJson(res, 400, { error: 'Bad request' }) }
    const pathname = url.pathname

    const isApi = (sub) => pathname === `${apiBase}${sub}` || pathname === `/api${sub}`

    try {
      if (isApi('/health')) {
        if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' })
        return sendJson(res, 200, {
          ok: true,
          version,
          apiVersion: 'v1',
          capabilities: ['health', 'primer', 'bootstrap', 'directory', 'subjects', 'acute-events', 'documents', 'questions', 'records', 'emergency-hospitals', 'unified-scores'],
        })
      }
      if (isApi('/primer')) {
        if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' })
        return sendJson(res, 200, primer || {})
      }
      if (isApi('/bootstrap')) {
        if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' })
        return sendJson(res, 200, workbench.bootstrap(url.searchParams.get('subjectId')))
      }
      if (isApi('/root')) {
        if (req.method === 'GET') return sendJson(res, 200, { ok: true, ...workbench.currentRootInfo() })
        if (req.method === 'POST') return sendJson(res, 200, { ok: true, ...workbench.setRoot((await readJsonBody(req)).dir) })
        return sendJson(res, 405, { error: 'Method not allowed' })
      }
      if (isApi('/files')) {
        if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' })
        return sendJson(res, 200, { files: workbench.listFiles() })
      }
      if (isApi('/subjects')) {
        if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' })
        const created = workbench.createSubject(await readJsonBody(req))
        return sendJson(res, 201, { subject: created, bootstrap: workbench.bootstrap(created.id) })
      }
      if (isApi('/acute-events')) {
        if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' })
        const created = workbench.createAcuteEvent(await readJsonBody(req))
        return sendJson(res, 201, { event: created, bootstrap: workbench.bootstrap(created.subjectId) })
      }
      if (isApi('/documents')) {
        if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' })
        const created = workbench.indexDocument(await readJsonBody(req))
        return sendJson(res, 201, { document: created, bootstrap: workbench.bootstrap(created.subjectId) })
      }
      if (isApi('/questions')) {
        if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' })
        const created = workbench.createQuestion(await readJsonBody(req))
        return sendJson(res, 201, { question: created, bootstrap: workbench.bootstrap(created.subjectId) })
      }
      if (isApi('/emergency-hospitals')) {
        if (req.method === 'GET') {
          const sid = url.searchParams.get('subjectId') || workbench.bootstrap().activeSubjectId
          return sendJson(res, 200, { ok: true, hospitals: sid ? workbench.getEmergencyHospitals(sid) : [] })
        }
        if (req.method === 'POST') {
          const body = await readJsonBody(req)
          const saved = workbench.saveEmergencyHospitals(body)
          return sendJson(res, 200, { ...saved, bootstrap: workbench.bootstrap(saved.subjectId) })
        }
        return sendJson(res, 405, { error: 'Method not allowed' })
      }
      if (isApi('/unified-scores')) {
        if (req.method === 'GET') {
          const sid = url.searchParams.get('subjectId') || workbench.bootstrap().activeSubjectId
          return sendJson(res, 200, { ok: true, inputs: sid ? workbench.getUnifiedScore(sid) : null })
        }
        if (req.method === 'POST') {
          const body = await readJsonBody(req)
          const saved = workbench.saveUnifiedScore(body)
          return sendJson(res, 200, { ...saved, bootstrap: workbench.bootstrap(saved.subjectId) })
        }
        return sendJson(res, 405, { error: 'Method not allowed' })
      }
      if (isApi('/records')) {
        if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' })
        const body = await readJsonBody(req)
        const saved = workbench.saveRecord(body)
        return sendJson(res, 200, { ...saved, bootstrap: workbench.bootstrap(body.subjectId || body.profileKey) })
      }
    } catch (error) {
      return sendJson(res, error.status || 500, { ok: false, error: error.message || String(error) })
    }

    if (pathname.startsWith(`${apiBase}/`) && !pathname.startsWith(`${apiBase}/ui`)) {
      return sendJson(res, 404, { error: 'Unknown API route' })
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') return sendJson(res, 405, { error: 'Method not allowed' })
    if (!publicDir || !existsSync(publicDir)) { res.writeHead(500); return res.end('public dir missing') }
    const staticPath = stripMount(pathname)
    const file = resolveStatic(publicDir, staticPath === '/' ? '/index.html' : staticPath)
    const target = file || resolveStatic(publicDir, '/index.html')
    if (!target) { res.writeHead(404); return res.end('Not found') }
    res.writeHead(200, { 'content-type': contentType(target), 'cache-control': 'no-store' })
    if (req.method === 'HEAD') return res.end()
    const raw = readFileSync(target, 'utf8')
    const injected = /\.(?:html|css|js|mjs)$/.test(target)
      ? injectTokens(raw, { apiBase, version, displayVersion, buildDate })
      : raw
    res.end(injected)
  }
}

export function serveStandalone({ port = 0, host = '127.0.0.1', handler }) {
  return import('node:http').then(({ createServer }) => new Promise((resolveServer) => {
    const server = createServer(handler)
    server.listen(port, host, () => resolveServer(server))
  }))
}
