#!/usr/bin/env node
/**
 * 全量路由覆盖清单与静态/渲染探针（脑梗死工作台 v0.2.0）。
 * 供 scripts/check-probe-coverage.mjs 校验全量叶子路由覆盖。
 */
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const LEAF_ROUTES = [
  'dash',
  'pathways/modality-cards',
  'pathways/handoff',
  'scores/scores-unified',
  'metrics',
  'chart',
  'records/hospitals',
  'records/docs',
  'records/questions',
  'settings',
]

const appSrc = readFileSync(join(ROOT, 'public/app.js'), 'utf8')
if (!appSrc.length) {
  console.error('✗ public/app.js 为空')
  process.exit(1)
}
const missing = LEAF_ROUTES.filter((r) => !appSrc.includes(`'${r}'`))
if (missing.length) {
  console.error('✗ 缺少路由声明：', missing.join(', '))
  process.exit(1)
}
console.log(`✓ probe-cerebral-infarction-m2：${LEAF_ROUTES.length} 条叶子路由全部在 public/app.js 注册`)
