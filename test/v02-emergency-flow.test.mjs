import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { Workbench } from '../dsh/workbench.js'

function tempDirs() {
  const base = mkdtempSync(resolve('.ciwb-v02-'))
  const configRoot = join(base, 'config')
  const dataRoot = join(base, 'data')
  mkdirSync(configRoot)
  mkdirSync(dataRoot)
  return { base, configRoot, dataRoot }
}

test('应急医院 TOP 1-3、能力核实门禁与统一多维评分持久化至 SQLite profile_facts 并跨重启保留', () => {
  const paths = tempDirs()
  let wb = new Workbench({ configRoot: paths.configRoot })
  try {
    wb.setRoot(paths.dataRoot)
    const initial = wb.bootstrap()
    assert.equal(initial.schemaVersion, 2)
    const subjectId = initial.activeSubjectId
    assert.ok(subjectId)

    const customHospitals = [
      {
        id: 'eh-test-2', group: 'stroke_ivt', rank: 2,
        name: '测试卒中中心二院', dept: '急诊神经科', doctor: '王医生', phone: '010-81009992',
        distanceKm: 5.5, capabilityVerified: false, note: '待复核'
      },
      {
        id: 'eh-test-1', group: 'stroke_ivt', rank: 1,
        name: '测试高级卒中中心一院', dept: '卒中绿道', doctor: '李主任', phone: '010-81009991',
        distanceKm: 2.3, capabilityVerified: true, note: '24h 急诊 CT + 静脉溶栓'
      }
    ]
    const savedHosp = wb.saveRecord({ kind: 'emergency_hospitals', subjectId, payload: { hospitals: customHospitals } })
    assert.equal(savedHosp.ok, true)
    assert.equal(savedHosp.hospitals[0].id, 'eh-test-1')
    assert.equal(savedHosp.hospitals[0].rank, 1)
    assert.equal(savedHosp.hospitals[0].capabilityVerified, true)
    assert.equal(savedHosp.hospitals[1].rank, 2)

    const savedScore = wb.saveRecord({
      kind: 'unified_score',
      subjectId,
      payload: {
        inputs: {
          date: '2026-12-02', lkwHours: '3.2', sbp: '178', dbp: '96', glucose: '7.8',
          befastBalance: '0', befastEye: '0', befastFace: '1', befastArm: '1', befastSpeech: '1',
          nihssLoc: '0', nihssGazeVisual: '1', nihssFacial: '2', nihssArm: '3', nihssLeg: '2', nihssAtaxiaSensory: '1', nihssLangNeglect: '2',
          anticoagRecent: '0', bleedingHistory: '0', recentSurgery: '0', voiceNote: '急诊口述示例'
        }
      }
    })
    assert.equal(savedScore.ok, true)
    assert.equal(savedScore.inputs.lkwHours, '3.2')
    assert.equal(savedScore.inputs.nihssArm, '3')

    wb.saveRecord({ kind: 'app_setting', subjectId, payload: { key: 'theme', value: 'clinical-sage' } })
    assert.equal(wb.getAppSetting('theme'), 'clinical-sage')

    wb.close()
    wb = new Workbench({ configRoot: paths.configRoot })
    const reloaded = wb.bootstrap(subjectId)
    assert.equal(reloaded.facts.emergency_hospitals.length, 2)
    assert.equal(reloaded.facts.emergency_hospitals[0].name, '测试高级卒中中心一院')
    assert.equal(reloaded.facts.unified_score.lkwHours, '3.2')
    assert.equal(reloaded.facts.unified_score.sbp, '178')
    assert.equal(wb.getAppSetting('theme'), 'clinical-sage')
  } finally {
    wb.close()
    rmSync(paths.base, { recursive: true, force: true })
  }
})
