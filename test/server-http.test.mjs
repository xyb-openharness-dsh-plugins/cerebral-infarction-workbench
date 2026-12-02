import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { Workbench } from '../dsh/workbench.js'
import { createHandler, serveStandalone } from '../dsh/server.js'
import { version, displayVersion, build as buildDate } from '../lib/version.js'

test('HTTP 服务提供 public/ 静态资源、令牌注入、路径穿越防护与 v0.2.0 持久化 API', async () => {
  const base = mkdtempSync(resolve('.ciwb-http-'))
  const configRoot = join(base, 'config')
  const dataRoot = join(base, 'data')
  mkdirSync(configRoot)
  mkdirSync(dataRoot)
  const wb = new Workbench({ configRoot })
  wb.setRoot(dataRoot)
  const primer = JSON.parse(readFileSync(resolve('research/disease-primer.json'), 'utf8'))
  const handler = createHandler({
    apiBase: '/api/cerebral-infarction-workbench',
    publicDir: resolve('public'),
    workbench: wb,
    primer,
    version,
    displayVersion,
    buildDate,
  })
  const server = await serveStandalone({ port: 0, handler })
  try {
    const port = server.address().port
    const origin = `http://127.0.0.1:${port}`

    const idxRes = await fetch(`${origin}/`)
    assert.equal(idxRes.status, 200)
    const idxHtml = await idxRes.text()
    assert.ok(idxHtml.includes('v0.2.0'))
    assert.ok(idxHtml.includes('🚑 急诊医生接手卡'))
    assert.equal(idxHtml.includes('__VERSION_DISPLAY__'), false)

    const appRes = await fetch(`${origin}/app.js`)
    assert.equal(appRes.status, 200)
    const appJs = await appRes.text()
    assert.ok(appJs.includes('/api/cerebral-infarction-workbench'))
    assert.equal(appJs.includes('__API_BASE__'), false)

    const healthRes = await fetch(`${origin}/api/cerebral-infarction-workbench/health`)
    assert.equal(healthRes.status, 200)
    const health = await healthRes.json()
    assert.equal(health.ok, true)
    assert.equal(health.version, '0.2.0')

    const bootRes = await fetch(`${origin}/api/cerebral-infarction-workbench/bootstrap`)
    assert.equal(bootRes.status, 200)
    const boot = await bootRes.json()
    assert.equal(boot.subjects.length, 2)
    assert.ok(boot.activeSubjectId)

    const postRes = await fetch(`${origin}/api/cerebral-infarction-workbench/records`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        kind: 'unified_score',
        subjectId: boot.activeSubjectId,
        payload: { inputs: { date: '2026-12-02', lkwHours: '2.0', sbp: '162', dbp: '90', glucose: '6.8', befastFace: '1' } }
      }),
    })
    assert.equal(postRes.status, 200)
    const postBody = await postRes.json()
    assert.equal(postBody.ok, true)
    assert.equal(postBody.bootstrap.facts.unified_score.lkwHours, '2.0')

    const travRes = await fetch(`${origin}/%2e%2e/package.json`)
    assert.equal(travRes.status, 200)
    const travText = await travRes.text()
    assert.ok(travText.includes('<!doctype html>'), '路径穿越应回落 index.html 而非泄露仓库文件')
  } finally {
    await new Promise((r) => server.close(r))
    wb.close()
    rmSync(base, { recursive: true, force: true })
  }
})
