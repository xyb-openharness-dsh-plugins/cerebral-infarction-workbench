import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { FILES, expected, OUT } from '../scripts/migrate-public.mjs'

test('public/ 全部 9 件与 prototypes/v0.2 定点移植产物逐字节一致', () => {
  assert.ok(FILES.length >= 9)
  for (const f of FILES) {
    const actual = readFileSync(join(OUT, f), 'utf8')
    assert.equal(actual, expected(f), `public/${f} 与原型定点移植不一致`)
  }
})
