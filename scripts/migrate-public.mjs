#!/usr/bin/env node
/**
 * public/ 定点移植（脑梗死工作台 v0.2.0）：从 prototypes/v0.2 复制并做白名单定点替换。
 * 用法：
 *   node scripts/migrate-public.mjs
 *   node scripts/migrate-public.mjs --check
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const SRC = join(ROOT, 'prototypes/v0.2')
const OUT = join(ROOT, 'public')
const CHECK = process.argv.includes('--check')
const FILES = [
  'index.html',
  'app.js',
  'style.css',
  'demo-data.js',
  'primer-data.js',
  'primer.js',
  'primer.css',
  'page-view.js',
  'page-view.css',
]

const TITLE_OLD = '<title>脑梗死工作台 · 急性缺血性卒中急症闭环工作台（交互原型 v0.2）</title>'
const TITLE_NEW = '<title>脑梗死工作台 · 急性缺血性卒中急症闭环工作台</title>\n  <meta name="robots" content="noindex,nofollow">'
const BAR_OLD = '    <span>交互原型 v0.2 · 全部为模拟资料 · 虚构合成示例（0 患者访谈 · 0 临床审核）</span>\n    <span>仅本页演示 · 未接入 DSH/AI</span>'
const BAR_NEW = '    <span>开发版 · 本机 SQLite 持久化 · 虚构合成示例直到导入真实资料（0 患者访谈 · 0 临床审核）</span>\n    <span>版本 <b>__VERSION_DISPLAY__</b></span>'
const CHIP_OLD = '<span class="ver-chip" id="ver-chip">v0.2.0</span>'
const CHIP_NEW = '<span class="ver-chip" id="ver-chip">__VERSION_DISPLAY__</span>'
const FOOT_OLD = '<b id="app-version">v0.2.0</b><em id="app-build">2026-12-02</em>'
const FOOT_NEW = '<b id="app-version">__VERSION_DISPLAY__</b><em id="app-build">__BUILD_DATE__</em>'
const APPINFO_OLD = "var APP_INFO = { version: 'v0.2.0', build: '2026-12-02' };"
const APPINFO_NEW = "var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' };"

const BOOT_BLOCK = `

/* ── 开发版/宿主态数据源（scripts/migrate-public.mjs 注入点；原型无此块）── */
;(function () {
  var apiBase = "__API_BASE__"
  if (location.protocol === 'file:') return
  if (window.parent !== window) {
    var dieIds = ['agent-pane', 'agent-splitter', 'agent-toggle']
    for (var i = 0; i < dieIds.length; i++) {
      var dead = document.getElementById(dieIds[i])
      if (dead && dead.parentNode) dead.parentNode.removeChild(dead)
    }
  }
  window.CEREBRAL_API_BASE = apiBase
  fetch(apiBase + '/bootstrap').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
  }).then(function (b) {
    var app = window.CEREBRAL_APP
    if (!b || !app) return
    if (b.dataDirectory && b.dataDirectory.configured) {
      window.CEREBRAL_LIVE_API = true
      app.state.dataDirText = b.dataDirectory.dir || '已连接本机 SQLite 目录'
    }
    if (Array.isArray(b.subjects) && b.subjects.length) {
      var demoById = {}
      ;(window.DEMO_DATA.profiles || []).forEach(function (p) { demoById[p.id] = p })
      var factsMap = b.allSubjectFacts || {}
      window.DEMO_DATA.profiles = b.subjects.map(function (s) {
        var base = demoById[s.id] ? Object.assign({}, demoById[s.id]) : {
          id: s.id, displayLabel: s.displayLabel, subjectRole: s.subjectRole, isDemo: Boolean(s.isDemo),
          summaryTag: '本机患者档案', lkwText: '待补', discoveredText: '待补',
          imagingVerbatim: '待补充医院原件', historyVerbatim: '待补充', actionPlan: '疑似卒中请立即拨打 120 急诊。',
          meds: [], metrics: [], scoreInputs: {}, emergencyHospitals: [], documents: [], questions: [], acuteEvents: []
        }
        base.id = s.id
        base.displayLabel = s.displayLabel
        base.subjectRole = s.subjectRole
        base.isDemo = Boolean(s.isDemo)
        var f = factsMap[s.id] || {}
        if (Array.isArray(f.emergency_hospitals) && f.emergency_hospitals.length) base.emergencyHospitals = f.emergency_hospitals
        if (f.unified_score && typeof f.unified_score === 'object') base.scoreInputs = f.unified_score
        if (Array.isArray(f.metric_records) && f.metric_records.length) base.metrics = (base.metrics || []).concat(f.metric_records)
        if (s.id === b.activeSubjectId) {
          if (Array.isArray(b.documents)) base.documents = b.documents
          if (Array.isArray(b.questions)) base.questions = b.questions
          if (Array.isArray(b.acuteEvents)) base.acuteEvents = b.acuteEvents
        }
        return base
      })
      app.state.profileId = b.activeSubjectId || window.DEMO_DATA.profiles[0].id
      app.state.scoreDraft = null
      app.state.scoreSynced = true
      app.render()
    }
  }).catch(function (e) {
    console.warn('[cerebral-workbench] bootstrap 不可用，继续使用演示数据：', String((e && e.message) || e))
  })
})()
`

function sub(text, pattern, replacement, label) {
  const before = text
  const out = text.replace(pattern, () => replacement)
  if (out === before) {
    throw new Error(`migrate-public: 替换点未命中（${label}）——请对齐原型常量`)
  }
  return out
}

function migrateIndex(s) {
  return sub(sub(sub(sub(s,
    TITLE_OLD, TITLE_NEW, 'TITLE'),
    BAR_OLD, BAR_NEW, 'BAR'),
    CHIP_OLD, CHIP_NEW, 'CHIP'),
    FOOT_OLD, FOOT_NEW, 'FOOT')
}

function migrateApp(s) {
  return sub(s, APPINFO_OLD, APPINFO_NEW, 'APP_INFO') + BOOT_BLOCK
}

function expected(name) {
  const src = readFileSync(join(SRC, name), 'utf8')
  if (name === 'index.html') return migrateIndex(src)
  if (name === 'app.js') return migrateApp(src)
  return src
}

export { FILES, migrateIndex, migrateApp, expected, SRC, OUT }

function check() {
  const problems = []
  for (const f of FILES) {
    let current = ''
    try { current = readFileSync(join(OUT, f), 'utf8') } catch { problems.push(`public/${f} 缺失`); continue }
    if (current !== expected(f)) problems.push(`public/${f} 与 prototypes/v0.2 定点移植产物不一致`)
  }
  if (problems.length) { console.error('✗ public/ 与 prototypes/v0.2 定点移植不一致：\n  ' + problems.join('\n  ')); process.exit(1) }
  console.log(`✓ public/ ${FILES.length} 件与 prototypes/v0.2 定点移植一致`)
}

function build() {
  mkdirSync(OUT, { recursive: true })
  for (const f of FILES) writeFileSync(join(OUT, f), expected(f))
  console.log(`✓ public/ 已从 prototypes/v0.2 定点移植（${FILES.length} 件）`)
}

const INVOKED_DIRECTLY = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href
const _invoked = INVOKED_DIRECTLY || (process.argv[1] && process.argv[1].endsWith('migrate-public.mjs'))
if (_invoked) {
  if (CHECK) check()
  else build()
}
