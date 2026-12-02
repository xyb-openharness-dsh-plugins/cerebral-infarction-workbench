/* 脑梗死工作台 v0.2.0 · 急症五步闭环标准前端应用 */
;(function () {
  'use strict'

  var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' };
  var ROUTES = [
    'dash',
    'pathways/modality-cards',
    'pathways/handoff',
    'scores/scores-unified',
    'metrics',
    'chart',
    'records/hospitals',
    'records/docs',
    'records/questions',
    'settings'
  ];
  var THEMES = ['healing-paper', 'clinical-sage', 'dawn-clarity', 'night-paper']
  var VOICE_SCORE_DEMO = '急诊口述：最后正常时间 3.2 小时前，右侧面瘫、右上肢无力、说话含混，无行走失衡，无复视；血压 178/96，血糖 7.8；NIHSS 意识 0，凝视视野 1，面瘫 2，上肢 3，下肢 2，感觉共济 1，语言忽视 2；近48小时未服抗凝药，无出血史，无近期大手术。'

  var NAV = [
    { key: 'dash', title: '急症看板', sub: 'BE-FAST 红旗首屏与状态卡' },
    { key: 'pathways', title: '急救路径与对比', sub: '4 大卒中路径与 6 维对照' },
    { key: 'scores', title: '统一多维评分', sub: 'BE-FAST / NIHSS / 时间窗核对' },
    { key: 'metrics', title: '核心指标卡', sub: '8 项卒中指标与 3D 翻转卡' },
    { key: 'chart', title: '一图秀趋势', sub: 'NIHSS 与血压血糖多维曲线' },
    { key: 'records', title: '应急医院与资料', sub: '卒中中心 TOP 1-3 / 原件 / 问题' },
    { key: 'settings', title: '隐私与设置', sub: '资料目录 / 主题 / 适老大字' }
  ]

  var SUBTABS = {
    pathways: [
      { key: 'modality-cards', label: '四大救治路径与 6 维对比' },
      { key: 'handoff', label: '院前就医准备与交接清单' }
    ],
    scores: [
      { key: 'scores-unified', label: 'GBS 级统一多维评分与实时试算' }
    ],
    records: [
      { key: 'hospitals', label: '应急医院和医生（TOP 1-3）' },
      { key: 'docs', label: '资料原件与影像摘录' },
      { key: 'questions', label: '复诊问题与私密隔离' }
    ]
  }

  var state = {
    profileId: null,
    page: 'dash',
    sub: { pathways: 'modality-cards', scores: 'scores-unified', records: 'hospitals' },
    selectedPathway: 'ivt_45h',
    hospGroupFilter: 'all',
    dragHospId: null,
    scoreMode: 'manual',
    scoreDraft: null,
    scoreSynced: true,
    voiceDraftText: '',
    flipped: {},
    selMetrics: ['NIHSS_SCORE', 'SBP_MMHG', 'DBP_MMHG', 'GLUCOSE_MMOL'],
    themeIdx: 0,
    largeFont: false,
    agentOpen: false,
    dataDirText: '未配置（急症识别与演示档案可立即使用）',
    trialKeyword: '',
    trialRecords: [],
    trialTotal: 331,
    trialSnapshotDate: '2026-11-19'
  }

  function $(sel, root) { return (root || document).querySelector(sel) }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)) }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    })
  }
  function fmtNum(v, dec) {
    if (v === '' || v == null || !isFinite(Number(v))) return '待补'
    return Number(v).toFixed(dec == null ? 0 : dec)
  }
  function numOrNull(v) {
    if (v === '' || v == null) return null
    var n = Number(v)
    return isFinite(n) ? n : null
  }
  function flagOrNull(v) {
    return String(v) === '1' ? 1 : (String(v) === '0' ? 0 : null)
  }
  function data() { return window.DEMO_DATA || { profiles: [], METRIC_DEFS: [], INTERVENTION_PATHWAYS: [], EMERGENCY_HOSPITAL_GROUPS: [] } }
  function currentProfile() {
    var list = data().profiles || []
    for (var i = 0; i < list.length; i++) if (list[i].id === state.profileId) return list[i]
    state.profileId = list[0] ? list[0].id : null
    return list[0] || { id: 'empty', displayLabel: '默认档案', metrics: [], emergencyHospitals: [], documents: [], questions: [], meds: [] }
  }
  function metricDefs() { return data().METRIC_DEFS || [] }
  function defOf(key) {
    var defs = metricDefs()
    for (var i = 0; i < defs.length; i++) if (defs[i].key === key) return defs[i]
    return null
  }
  function metricSeries(prof, key) {
    return (prof.metrics || []).filter(function (m) { return m.metricKey === key })
      .sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')) })
  }
  function hospitalGroups() { return data().EMERGENCY_HOSPITAL_GROUPS || [] }
  function groupLabelOf(key) {
    var gs = hospitalGroups()
    for (var i = 0; i < gs.length; i++) if (gs[i].key === key) return gs[i].label
    return key || '卒中中心组'
  }
  function interventionPathways() { return data().INTERVENTION_PATHWAYS || [] }

  function ensureEmergencyHospitals(prof) {
    if (!Array.isArray(prof.emergencyHospitals)) prof.emergencyHospitals = []
    return prof.emergencyHospitals
  }

  function normalizeGroupRanks(prof, groupKey) {
    var list = ensureEmergencyHospitals(prof).filter(function (h) { return h.group === groupKey })
      .sort(function (a, b) { return Number(a.rank || 99) - Number(b.rank || 99) })
    list.forEach(function (h, idx) { h.rank = idx + 1 })
  }

  function sortedGroupHospitals(prof, groupKey) {
    return ensureEmergencyHospitals(prof).filter(function (h) { return h.group === groupKey })
      .sort(function (a, b) { return Number(a.rank || 99) - Number(b.rank || 99) })
  }

  var toastTimer = null
  function showToast(msg) {
    var el = $('#toast')
    if (!el) return
    el.textContent = msg
    el.classList.add('show')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(function () { el.classList.remove('show') }, 3200)
  }

  function erBannerHtml() {
    return '<div class="redflag-banner">' +
      '<strong>🚨 疑似急性脑卒中红旗：突发口角歪斜、单侧肢体麻木无力、说话含混/理解困难、走路失衡或单眼视物模糊，立即拨打 120！</strong>' +
      '<p>请优先记下“最后一次看起来正常的时间（LKW）”，切勿居家等待观望、切勿自行喂水喂药或自行判断“过窗”；即使症状短暂减轻或消失（TIA），也必须立即急诊评估。</p>' +
    '</div>'
  }

  /* ---------- Unified Multi-Score Computation (BE-FAST + NIHSS + Time Window & Bleeding Gate) ---------- */
  var SCORE_KEYS = [
    'date', 'lkwHours', 'sbp', 'dbp', 'glucose',
    'befastBalance', 'befastEye', 'befastFace', 'befastArm', 'befastSpeech',
    'nihssLoc', 'nihssGazeVisual', 'nihssFacial', 'nihssArm', 'nihssLeg', 'nihssAtaxiaSensory', 'nihssLangNeglect',
    'anticoagRecent', 'bleedingHistory', 'recentSurgery', 'voiceNote'
  ]

  function defaultScoreInputs(prof) {
    var today = data().TODAY || '2026-12-02'
    var saved = prof && prof.scoreInputs && typeof prof.scoreInputs === 'object' ? prof.scoreInputs : {}
    var out = { date: saved.date || today }
    SCORE_KEYS.forEach(function (k) {
      if (k === 'date') return
      out[k] = saved[k] != null ? String(saved[k]) : ''
    })
    return out
  }

  function activeScoreInputs(prof) {
    if (!state.scoreDraft) {
      state.scoreDraft = defaultScoreInputs(prof)
      state.scoreSynced = true
    }
    return state.scoreDraft
  }

  function computeUnifiedScores(inp) {
    var befastItems = [
      { label: 'B · 平衡/行走突然失稳', val: flagOrNull(inp.befastBalance) == null ? '待补' : (flagOrNull(inp.befastBalance) ? '有' : '未见'), pts: flagOrNull(inp.befastBalance) },
      { label: 'E · 视力模糊/复视/偏盲', val: flagOrNull(inp.befastEye) == null ? '待补' : (flagOrNull(inp.befastEye) ? '有' : '未见'), pts: flagOrNull(inp.befastEye) },
      { label: 'F · 一侧面部不对称/口角歪斜', val: flagOrNull(inp.befastFace) == null ? '待补' : (flagOrNull(inp.befastFace) ? '有' : '未见'), pts: flagOrNull(inp.befastFace) },
      { label: 'A · 单侧手臂无力/下垂或麻木', val: flagOrNull(inp.befastArm) == null ? '待补' : (flagOrNull(inp.befastArm) ? '有' : '未见'), pts: flagOrNull(inp.befastArm) },
      { label: 'S · 说话含混/找词或理解困难', val: flagOrNull(inp.befastSpeech) == null ? '待补' : (flagOrNull(inp.befastSpeech) ? '有' : '未见'), pts: flagOrNull(inp.befastSpeech) }
    ]
    var bfKnown = befastItems.filter(function (x) { return x.pts != null })
    var bfHits = bfKnown.reduce(function (a, b) { return a + b.pts }, 0)
    var bfMiss = befastItems.length - bfKnown.length
    var bfBand = bfHits > 0
      ? '⚠️ ' + bfHits + ' 项阳性（任一项命中即刻拨打 120）'
      : (bfMiss === befastItems.length ? '待补' : (bfMiss ? '0 项阳性 · ' + bfMiss + ' 项待补' : '0 项阳性（仍不可排除卒中）'))

    var nihssDefs = [
      ['意识水平与定向指令 (0–7)', 'nihssLoc'],
      ['凝视与视野缺损 (0–5)', 'nihssGazeVisual'],
      ['面瘫程度 (0–3)', 'nihssFacial'],
      ['上肢运动力量 (0–8)', 'nihssArm'],
      ['下肢运动力量 (0–8)', 'nihssLeg'],
      ['共济失调与感觉 (0–4)', 'nihssAtaxiaSensory'],
      ['语言、构音与忽视 (0–7)', 'nihssLangNeglect']
    ]
    var nihssItems = nihssDefs.map(function (pair) {
      var n = numOrNull(inp[pair[1]])
      return { label: pair[0], val: n == null ? '待补' : (n + ' 分'), pts: n }
    })
    var niKnown = nihssItems.filter(function (x) { return x.pts != null })
    var niSum = niKnown.reduce(function (a, b) { return a + b.pts }, 0)
    var niMiss = nihssItems.length - niKnown.length
    var niBand = niMiss === nihssItems.length
      ? '待补'
      : (niMiss > 0 ? ('已录合计 ' + niSum + ' 分 · ' + niMiss + ' 项待补')
        : (niSum === 0 ? '0 分（无明显记录缺损）'
          : (niSum <= 4 ? (niSum + ' 分 · 轻度缺损参考区')
            : (niSum <= 15 ? (niSum + ' 分 · 中度缺损参考区')
              : (niSum + ' 分 · 较高缺损参考区，高度关注大血管闭塞与气道')))))

    var lkw = numOrNull(inp.lkwHours)
    var sbp = numOrNull(inp.sbp)
    var dbp = numOrNull(inp.dbp)
    var glu = numOrNull(inp.glucose)
    var ac = flagOrNull(inp.anticoagRecent)
    var bld = flagOrNull(inp.bleedingHistory)
    var surg = flagOrNull(inp.recentSurgery)

    var lkwHint = lkw == null ? '待补（切勿猜测，直接拨打 120）'
      : (lkw <= 4.5 ? '≤4.5h：处于静脉溶栓（rt-PA/TNK）常见评估窗，同时可按需筛查取栓'
        : (lkw <= 6 ? '4.5–6h：常规 6h 机械取栓评估窗与扩展溶栓影像评估窗'
          : (lkw <= 24 ? '6–24h：大血管闭塞（LVO）多模态影像筛选机械取栓评估窗'
            : '>24h：仍须卒中中心急诊评估病因与稳态监护，不可自行延误')))
    var bpVal = (sbp == null && dbp == null) ? '待补' : ((sbp == null ? '待补' : sbp) + ' / ' + (dbp == null ? '待补' : dbp) + ' mmHg')
    var bpOver = (sbp != null && sbp >= 185) || (dbp != null && dbp >= 110)
    var bpHint = (sbp == null || dbp == null) ? '待补收缩压与舒张压'
      : (bpOver ? '≥185/110 mmHg：超出指南溶栓前血压核对阈值，须由急诊医生处理' : '<185/110 mmHg：低于指南溶栓前血压上限阈值')
    var gluHint = glu == null ? '待补指尖血糖'
      : (glu < 2.8 ? '<2.8 mmol/L：低血糖警戒！须急诊立即核对排除低血糖模拟卒中'
        : (glu > 22.2 ? '>22.2 mmol/L：显著高血糖，须急诊核对并监测' : '2.8–22.2 mmol/L：已记录供急诊核对'))
    var contraHits = [ac, bld, surg].filter(function (x) { return x === 1 }).length
    var contraMiss = [ac, bld, surg].filter(function (x) { return x == null }).length
    var contraSummary = contraHits > 0
      ? ('⚠️ ' + contraHits + ' 项出血/抗凝禁忌提醒命中（急诊必第一时间告知）')
      : (contraMiss ? (contraMiss + ' 项禁忌核对项待补') : '3 项院前常见出血禁忌核对未见阳性（最终以急诊 CT/化验为准）')

    var windowItems = [
      { label: '距最后正常时间（LKW）', val: lkw == null ? '待补' : (lkw + ' 小时'), ptsText: lkwHint, miss: lkw == null },
      { label: '急诊/院前血压（185/110 核对）', val: bpVal, ptsText: bpHint, miss: sbp == null || dbp == null },
      { label: '指尖/静脉血糖（2.8 mmol/L 核对）', val: glu == null ? '待补' : (glu + ' mmol/L'), ptsText: gluHint, miss: glu == null },
      { label: '近 48h 抗凝药（华法林/DOAC）', val: ac == null ? '待补' : (ac ? '有（必告知末次时间）' : '无'), ptsText: ac == null ? '待补' : (ac ? '⚠️ 重点核对项' : '已核对无'), miss: ac == null },
      { label: '颅内/活动性出血史', val: bld == null ? '待补' : (bld ? '有（高危红线）' : '无'), ptsText: bld == null ? '待补' : (bld ? '⚠️ 重点核对项' : '已核对无'), miss: bld == null },
      { label: '近 3 个月大手术或严重头外伤', val: surg == null ? '待补' : (surg ? '有（须告知医生）' : '无'), ptsText: surg == null ? '待补' : (surg ? '⚠️ 重点核对项' : '已核对无'), miss: surg == null }
    ]
    var winTag = lkw == null ? '时间窗待补'
      : (lkw <= 4.5 ? '≤4.5h 溶栓窗' : (lkw <= 6 ? '4.5–6h 取栓窗' : (lkw <= 24 ? '6–24h 筛选取栓窗' : '>24h 急诊稳态窗')))
    if (contraHits > 0 || bpOver || (glu != null && glu < 2.8)) winTag += ' · 有核对红旗'

    return {
      befast: { hits: bfHits, missing: bfMiss, band: bfBand, items: befastItems },
      nihss: { sum: niSum, missing: niMiss, band: niBand, items: nihssItems },
      window: { lkw: lkw, lkwHint: lkwHint, bpVal: bpVal, bpOver: bpOver, bpHint: bpHint, glu: glu, gluHint: gluHint, contraHits: contraHits, contraSummary: contraSummary, tag: winTag, items: windowItems }
    }
  }

  function parseVoiceScoreText(txt, base) {
    var out = Object.assign({}, base)
    var s = String(txt || '')
    out.voiceNote = s
    function pickNum(re) {
      var m = s.match(re)
      return m && isFinite(Number(m[1])) ? String(Number(m[1])) : null
    }
    var lkw = pickNum(/(?:最后正常(?:时间)?|LKW|发病)\s*[:：]?\s*(\d+(?:\.\d+)?)\s*(?:小时|h)/i)
    if (lkw != null) out.lkwHours = lkw
    var bpM = s.match(/血压\s*[:：]?\s*(\d{2,3})\s*[\/／]\s*(\d{2,3})/)
    if (bpM) { out.sbp = bpM[1]; out.dbp = bpM[2] }
    var glu = pickNum(/血糖\s*[:：]?\s*(\d+(?:\.\d+)?)/)
    if (glu != null) out.glucose = glu

    var nihssMap = [
      ['nihssLoc', /意识\s*[:：]?\s*(\d+)/],
      ['nihssGazeVisual', /凝视(?:视野)?\s*[:：]?\s*(\d+)/],
      ['nihssFacial', /面瘫\s*[:：]?\s*(\d+)/],
      ['nihssArm', /上肢\s*[:：]?\s*(\d+)/],
      ['nihssLeg', /下肢\s*[:：]?\s*(\d+)/],
      ['nihssAtaxiaSensory', /(?:感觉共济|共济(?:失调)?(?:感觉)?)\s*[:：]?\s*(\d+)/],
      ['nihssLangNeglect', /(?:语言忽视|语言(?:构音)?)\s*[:：]?\s*(\d+)/]
    ]
    nihssMap.forEach(function (pair) {
      var n = pickNum(pair[1])
      if (n != null) out[pair[0]] = n
    })

    if (/无(?:行走失衡|平衡障碍|步态不稳)/.test(s)) out.befastBalance = '0'
    else if (/失衡|走不稳|共济失调/.test(s)) out.befastBalance = '1'
    if (/无(?:复视|视物模糊|视力下降|偏盲)/.test(s)) out.befastEye = '0'
    else if (/复视|视物模糊|视力变化|偏盲/.test(s)) out.befastEye = '1'
    if (/无(?:面瘫|口角歪斜|面部不对称)/.test(s)) out.befastFace = '0'
    else if (/面瘫|口角歪斜|面部不对称/.test(s)) out.befastFace = '1'
    if (/无(?:上肢无力|手臂无力|单侧无力)/.test(s)) out.befastArm = '0'
    else if (/上肢无力|手臂无力|偏瘫|肢体无力/.test(s)) out.befastArm = '1'
    if (/无(?:言语含混|说话含混|失语)/.test(s)) out.befastSpeech = '0'
    else if (/说话含混|言语含混|失语|构音障碍/.test(s)) out.befastSpeech = '1'

    if (/(?:未服|无)抗凝/.test(s)) out.anticoagRecent = '0'
    else if (/抗凝|华法林|利伐沙班|阿哌沙班|达比加群/.test(s)) out.anticoagRecent = '1'
    if (/无(?:颅内|活动性)?出血/.test(s)) out.bleedingHistory = '0'
    else if (/颅内出血|消化道出血|活动性出血/.test(s)) out.bleedingHistory = '1'
    if (/无(?:近期)?大?手术/.test(s)) out.recentSurgery = '0'
    else if (/近期大手术|头外伤/.test(s)) out.recentSurgery = '1'
    return out
  }

  function renderScoreLiveArea(inp) {
    var res = computeUnifiedScores(inp)
    function rowHtml(label, val, ptsText, isMissing, wide) {
      return '<div class="score-var' + (isMissing ? ' missing' : '') + (wide ? ' wide' : '') + '">' +
        '<span>' + esc(label) + '</span>' +
        '<b>' + esc(val) + '</b>' +
        '<em>' + esc(ptsText) + '</em>' +
      '</div>'
    }
    var bfRows = res.befast.items.map(function (it) {
      var miss = it.pts == null
      return rowHtml(it.label, it.val, miss ? '待补' : (it.pts ? '阳性 +1' : '未见 0'), miss, false)
    }).join('')
    var niRows = res.nihss.items.map(function (it) {
      var miss = it.pts == null
      return rowHtml(it.label, it.val, miss ? '待补' : ('+' + it.pts + ' 分'), miss, false)
    }).join('')
    var winRows = res.window.items.map(function (it) {
      return rowHtml(it.label, it.val, it.ptsText, it.miss, true)
    }).join('')

    function present(v, unit) { return v !== '' && v != null ? v + unit : '待补' }
    var sharedRows = [
      ['BE-FAST 突发体征（5 项）', res.befast.hits + ' 项阳性（待补 ' + res.befast.missing + ' 项）', 'FAST / BE-FAST 院前急救触发', res.befast.band],
      ['NIHSS 神经缺损拆分总分', res.nihss.missing === 7 ? '待补' : (res.nihss.sum + ' 分（待补 ' + res.nihss.missing + ' 项）'), 'NIHSS 神经功能缺损对照', res.nihss.band],
      ['距最后正常时间（LKW）', present(inp.lkwHours, ' 小时'), '溶栓 4.5h / 取栓 6h / 24h 时间窗', res.window.lkwHint],
      ['急诊血压（SBP / DBP）', res.window.bpVal, '溶栓前 185/110 mmHg 核对', res.window.bpHint],
      ['指尖/静脉血糖', present(inp.glucose, ' mmol/L'), '低血糖（<2.8）模拟卒中排查', res.window.gluHint],
      ['抗凝 / 出血史 / 近期大手术', (inp.anticoagRecent === '' ? '抗凝待补' : (inp.anticoagRecent === '1' ? '抗凝+' : '抗凝-')) + ' · ' + (inp.bleedingHistory === '' ? '出血史待补' : (inp.bleedingHistory === '1' ? '出血史+' : '出血史-')) + ' · ' + (inp.recentSurgery === '' ? '手术史待补' : (inp.recentSurgery === '1' ? '手术史+' : '手术史-')), '出血禁忌与再灌注安全核对', res.window.contraSummary]
    ]

    return '<div class="score-card-grid">' +
      '<div class="score-card">' +
        '<div class="sc-head"><h4>FAST / BE-FAST 突发神经体征识别</h4><span class="tag ' + (res.befast.hits > 0 ? 'warn' : 'ok') + '">' + esc(res.befast.hits) + ' / 5 · ' + esc(res.befast.band) + '</span></div>' +
        '<p class="sc-sub">' + (res.befast.missing ? ('尚有 ' + res.befast.missing + ' 项待补（绝不按 0 伪算）') : '5 项齐备；任一项阳性均须即刻拨打 120，症状缓解亦不观望') + '</p>' +
        '<div class="score-vars">' + bfRows + '</div>' +
      '</div>' +
      '<div class="score-card">' +
        '<div class="sc-head"><h4>NIHSS 神经功能缺损评分（拆分对照）</h4><span class="tag ' + (res.nihss.sum >= 6 ? 'warn' : 'ok') + '">' + esc(res.nihss.band) + '</span></div>' +
        '<p class="sc-sub">' + (res.nihss.missing ? ('尚有 ' + res.nihss.missing + ' 项待补（缺项严格不补 0）') : '7 组齐备；实际 NIHSS 以急诊神经科医生床旁评定原话为准') + '</p>' +
        '<div class="score-vars">' + niRows + '</div>' +
      '</div>' +
      '<div class="score-card">' +
        '<div class="sc-head"><h4>溶栓/取栓时间窗（4.5h/6h/24h）与出血禁忌核对</h4><span class="tag ' + (res.window.contraHits > 0 || res.window.bpOver ? 'warn' : 'ok') + '">' + esc(res.window.tag) + '</span></div>' +
        '<p class="sc-sub">仅作院前/急诊核对清单，最终溶栓或取栓方案完全由卒中中心团队评估决定</p>' +
        '<div class="score-vars">' + winRows + '</div>' +
      '</div>' +
    '</div>' +
    '<h3 class="sub-h3">三套评分共享变量实时对照表</h3>' +
    '<div class="table-wrap"><table class="data-table"><thead><tr><th>共享变量</th><th>当前录入值</th><th>关联评分与时间窗规则</th><th>实时核对提示</th></tr></thead><tbody>' +
      sharedRows.map(function (r) {
        return '<tr><td><strong>' + esc(r[0]) + '</strong></td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td><td>' + esc(r[3]) + '</td></tr>'
      }).join('') +
    '</tbody></table></div>'
  }

  function flagSelect(name, cur, yesText) {
    return '<select name="' + name + '">' +
      '<option value=""' + (cur === '' ? ' selected' : '') + '>待补 · 未核实</option>' +
      '<option value="0"' + (cur === '0' ? ' selected' : '') + '>0 · 否/未见</option>' +
      '<option value="1"' + (cur === '1' ? ' selected' : '') + '>1 · ' + yesText + '</option>' +
    '</select>'
  }

  function renderUnifiedScores(prof) {
    var inp = activeScoreInputs(prof)
    var badgeHtml = state.scoreSynced
      ? '<span class="tag ok" id="score-live-badge">✓ 已同步本机档案/SQLite</span>'
      : '<span class="tag warn" id="score-live-badge">⚡ 实时试算中（未保存）</span>'

    var modeHtml = '<div class="score-mode-bar">' +
      '<div class="toolbar">' +
        '<button type="button" class="' + (state.scoreMode === 'manual' ? 'btn-primary' : 'btn-ghost') + '" data-action="score-mode" data-mode="manual">⌨️ 手工快速输入（实时算分）</button>' +
        '<button type="button" class="' + (state.scoreMode === 'voice' ? 'btn-primary' : 'btn-ghost') + '" data-action="score-mode" data-mode="voice">🎙️ 语音/一句话急诊后录入</button>' +
      '</div>' +
      badgeHtml +
    '</div>'

    function numFld(name, label, step, min, max) {
      return '<label class="fld"><span>' + label + '</span><input type="number" step="' + step + '" min="' + min + '" max="' + max + '" name="' + name + '" value="' + esc(inp[name]) + '" placeholder="待补"></label>'
    }

    var inputPanel = ''
    if (state.scoreMode === 'voice') {
      inputPanel = '<div class="voice-box">' +
        '<label class="fld"><span>粘贴或口述急诊/院前卒中摘要（支持识别最后正常时间 LKW、血压、血糖、BE-FAST 体征、NIHSS 拆分项及抗凝/出血/手术史）</span>' +
        '<textarea id="voice-score-input" rows="4" placeholder="' + esc(VOICE_SCORE_DEMO) + '">' + esc(state.voiceDraftText) + '</textarea></label>' +
        '<div class="toolbar">' +
          '<button type="button" class="btn-primary" data-action="parse-save-voice-score">保存并评分</button>' +
          '<button type="button" class="btn-ghost" data-action="fill-voice-score-demo">填入急诊口述示例</button>' +
        '</div>' +
      '</div>'
    } else {
      inputPanel = '<form id="unified-score-form" class="score-form">' +
        '<div class="score-input-grid">' +
          '<label class="fld"><span>评估日期</span><input type="date" name="date" value="' + esc(inp.date) + '"></label>' +
          numFld('lkwHours', '距最后正常时间 LKW (小时)', '0.1', '0', '168') +
          numFld('sbp', '收缩压 SBP (mmHg)', '1', '50', '300') +
          numFld('dbp', '舒张压 DBP (mmHg)', '1', '30', '200') +
          numFld('glucose', '指尖/静脉血糖 (mmol/L)', '0.1', '1', '40') +
          '<label class="fld"><span>B · 平衡/行走失稳</span>' + flagSelect('befastBalance', inp.befastBalance, '有（突发失衡）') + '</label>' +
          '<label class="fld"><span>E · 视力模糊/复视</span>' + flagSelect('befastEye', inp.befastEye, '有（视物异常）') + '</label>' +
          '<label class="fld"><span>F · 口角歪斜/面瘫</span>' + flagSelect('befastFace', inp.befastFace, '有（面部不对称）') + '</label>' +
          '<label class="fld"><span>A · 单侧手臂无力</span>' + flagSelect('befastArm', inp.befastArm, '有（肢体无力/麻木）') + '</label>' +
          '<label class="fld"><span>S · 言语含混/失语</span>' + flagSelect('befastSpeech', inp.befastSpeech, '有（言语困难）') + '</label>' +
          numFld('nihssLoc', 'NIHSS 意识水平 (0–7)', '1', '0', '7') +
          numFld('nihssGazeVisual', 'NIHSS 凝视与视野 (0–5)', '1', '0', '5') +
          numFld('nihssFacial', 'NIHSS 面瘫 (0–3)', '1', '0', '3') +
          numFld('nihssArm', 'NIHSS 上肢运动 (0–8)', '1', '0', '8') +
          numFld('nihssLeg', 'NIHSS 下肢运动 (0–8)', '1', '0', '8') +
          numFld('nihssAtaxiaSensory', 'NIHSS 共济与感觉 (0–4)', '1', '0', '4') +
          numFld('nihssLangNeglect', 'NIHSS 语言与忽视 (0–7)', '1', '0', '7') +
          '<label class="fld"><span>近 48h 抗凝药（华法林/DOAC）</span>' + flagSelect('anticoagRecent', inp.anticoagRecent, '有（急诊必报）') + '</label>' +
          '<label class="fld"><span>颅内/活动性出血史</span>' + flagSelect('bleedingHistory', inp.bleedingHistory, '有（高危红线）') + '</label>' +
          '<label class="fld"><span>近 3 个月大手术/头外伤</span>' + flagSelect('recentSurgery', inp.recentSurgery, '有（须核对）') + '</label>' +
        '</div>' +
        '<div class="toolbar">' +
          '<button type="button" class="btn-primary" data-action="save-unified-score">保存并评分</button>' +
          '<button type="button" class="btn-ghost" data-action="reset-unified-score">恢复档案已存值</button>' +
        '</div>' +
      '</form>'
    }

    return erBannerHtml() + '<section class="card">' +
      '<div class="card-head"><div><h2>GBS 级统一多维评分与实时试算（BE-FAST / NIHSS / 溶栓取栓时间窗与出血禁忌核对）</h2><p>一次录入共享变量，实时对照三套急症核对卡与 4.5h / 6h / 24h 时间窗；缺项严格显示「待补」，绝不伪算 0 分；仅供急诊交接与复诊核对，不替代临床评估</p></div></div>' +
      modeHtml +
      inputPanel +
      '<div id="score-live-area">' + renderScoreLiveArea(inp) + '</div>' +
    '</section>'
  }

  /* ---------- 4 Rescue Pathway Cards + 6-Dim Comparison Table ---------- */
  function renderModalityCards(prof) {
    var pathways = interventionPathways()
    var activePw = pathways[0]
    for (var i = 0; i < pathways.length; i++) if (pathways[i].key === state.selectedPathway) activePw = pathways[i]

    var cardsHtml = pathways.map(function (pw) {
      var isSel = activePw && pw.key === activePw.key
      var hs = sortedGroupHospitals(prof, pw.linkedGroup).slice(0, 3)
      var hospHtml = hs.length
        ? '<ul class="pw-hosp-list">' + hs.map(function (h) {
            return '<li>' +
              (Number(h.rank) === 1 ? '<span class="tag ok">🏠❤️ 首选送医</span> ' : '<span class="tag">TOP ' + esc(h.rank) + '</span> ') +
              '<strong>' + esc(h.name) + '</strong> · <small>' + esc(h.dept || '') + (h.doctor ? ' · ' + esc(h.doctor) : '') + (h.phone ? ' · ' + esc(h.phone) : '') + '</small>' +
              (h.capabilityVerified ? ' <span class="tag ok">✓ 能力已核</span>' : ' <span class="tag warn">⚠️ 未核能力</span>') +
            '</li>'
          }).join('') + '</ul>'
        : '<p class="muted">该卒中救治分组暂未登记医院，可点击按钮前往配置 TOP 1-3。</p>'

      return '<article class="pathway-card' + (isSel ? ' selected' : '') + '" data-action="select-pathway" data-pathway="' + esc(pw.key) + '">' +
        '<div class="pw-head"><div><span class="pill-tag">' + esc(pw.badge || '卒中路径') + '</span><h3>' + esc(pw.title) + '</h3><p>' + esc(pw.subtitle) + '</p></div>' +
        '<button type="button" class="btn-ghost" data-action="jump-hospitals" data-group="' + esc(pw.linkedGroup) + '">跳转到应急医院（' + esc(groupLabelOf(pw.linkedGroup)) + '） →</button></div>' +
        '<div class="pw-cols">' +
          '<div><strong>患者与家属关键安全提醒</strong><ul class="pw-list">' + (pw.reminders || []).map(function (r) { return '<li>' + esc(r) + '</li>' }).join('') + '</ul></div>' +
          '<div><strong>急诊/复诊待问医生话术</strong><ul class="pw-list">' + (pw.doctorQuestions || []).map(function (q) { return '<li>' + esc(q) + '</li>' }).join('') + '</ul></div>' +
        '</div>' +
        '<div class="pw-hosp-box"><strong>关联卒中中心医院资源组（TOP 1-3）</strong>' + hospHtml + '</div>' +
      '</article>'
    }).join('')

    var dimRows = [
      { key: 'windowRule', label: '适用场景与时间窗边界' },
      { key: 'imagingReq', label: '核心影像与评估条件' },
      { key: 'contraindication', label: '关键禁忌与出血红线核对' },
      { key: 'bpVital', label: '血压与生命体征监测口径' },
      { key: 'handoffKey', label: '院前/急诊交接要点' },
      { key: 'followupWatch', label: '后续监护与并发症观察' }
    ]

    var tableHtml = '<div class="table-wrap"><table class="data-table"><thead><tr><th>对比维度</th>' +
      pathways.map(function (pw) { return '<th>' + esc(pw.title) + '</th>' }).join('') +
      '</tr></thead><tbody>' +
      dimRows.map(function (d) {
        return '<tr><td><strong>' + esc(d.label) + '</strong></td>' +
          pathways.map(function (pw) { return '<td>' + esc((pw.dims && pw.dims[d.key]) || '—') + '</td>' }).join('') +
        '</tr>'
      }).join('') +
      '</tbody></table></div>'

    var detailBar = activePw
      ? '<div class="pw-detail-bar"><div><strong>当前聚焦路径：' + esc(activePw.title) + '</strong> · 关联卒中资源组：' + esc(groupLabelOf(activePw.linkedGroup)) + '</div>' +
        '<div class="toolbar"><button type="button" class="btn-primary" data-action="jump-hospitals" data-group="' + esc(activePw.linkedGroup) + '">跳转到应急医院 →</button><button type="button" class="btn-ghost" data-action="open-er-card">🚑 打开 30 秒接手卡</button></div></div>'
      : ''

    return erBannerHtml() + '<section class="card">' +
      '<div class="card-head"><div><h2>急性脑梗死四大救治路径管理与 6 维对比（联动卒中中心应急医院）</h2><p>覆盖静脉溶栓 rt-PA/TNK（4.5h 窗）、血管内机械取栓 EVT（6–24h 窗）、卒中单元血压/抗板/吞咽稳态与大面积脑梗降颅压/去骨瓣减压四条核心路径；点击任意卡片可聚焦并一键跳转管理对应卒中中心</p></div></div>' +
      detailBar +
      '<div class="pathway-grid">' + cardsHtml + '</div>' +
      '<h3 class="sub-h3">四大急性脑梗死救治路径 6 维临床边界对比表</h3>' +
      tableHtml +
    '</section>'
  }

  function renderHandoffForm(prof) {
    var inp = activeScoreInputs(prof)
    return erBannerHtml() + '<section class="card">' +
      '<div class="card-head"><div><h2>院前就医准备与交接清单（呼救 120 后可选填写）</h2><p>资料不齐也没关系；不了解的条目请留空或选“未知”，切勿因整理清单延误拨打 120</p></div>' +
      '<button type="button" class="btn-primary" data-action="open-er-card">🚑 预览 30 秒急诊接手卡</button></div>' +
      '<form id="handoff-event-form" class="score-form">' +
        '<div class="score-input-grid">' +
          '<label class="fld"><span>最后一次看起来正常的时间（LKW）</span><input type="datetime-local" name="lkwTime"></label>' +
          '<label class="fld"><span>首次发现异常的时间</span><input type="datetime-local" name="firstObservedTime"></label>' +
          '<label class="fld"><span>记录者/目击者身份</span><select name="reporterRole"><option value="caregiver">家属或照护者</option><option value="self">本人</option><option value="witness">其他目击者</option><option value="unknown">未知</option></select></label>' +
          '<label class="fld"><span>已知抗凝/抗板与病史补充</span><input name="note" value="' + esc(prof.historyVerbatim || '') + '" placeholder="例如：高血压、房颤、末次服药时间"></label>' +
        '</div>' +
        '<div class="toolbar">' +
          '<button type="button" class="btn-primary" data-action="save-acute-handoff">保存本次急症交接记录到本机 SQLite</button>' +
          '<button type="button" class="btn-ghost" data-action="go-page" data-to="scores">前往统一多维评分试算 →</button>' +
        '</div>' +
      '</form>' +
      '<h3 class="sub-h3">已保存的急症交接事件（' + (prof.acuteEvents || []).length + ' 条）</h3>' +
      '<ul class="list">' + ((prof.acuteEvents || []).map(function (ev) {
        return '<li><div><strong>急症交接记录 · ' + esc(ev.createdAt || '') + '</strong><small>记录者角色：' + esc(ev.reporterRole || 'unknown') + ' · 状态：' + esc(ev.state || 'handed_off') + ' · 口径：本人/照护者自述，未经核实</small></div></li>'
      }).join('') || '<li class="muted">暂无已保存急症事件；当前档案 LKW 摘要为：' + esc(prof.lkwText || '待补') + '（距评估 ' + esc(inp.lkwHours || '待补') + ' 小时）</li>') + '</ul>' +
    '</section>'
  }

  /* ---------- Path-linked TOP 1-3 Stroke Center Emergency Hospitals Tab ---------- */
  function renderEmergencyHospitals(prof) {
    var all = ensureEmergencyHospitals(prof)
    var groups = hospitalGroups()
    var filter = state.hospGroupFilter || 'all'
    var list = (filter === 'all' ? all.slice() : all.filter(function (h) { return h.group === filter }))
      .sort(function (a, b) {
        if (a.group !== b.group) return String(a.group).localeCompare(String(b.group))
        return Number(a.rank || 99) - Number(b.rank || 99)
      })

    var pillsHtml = '<div class="hosp-filter-bar">' +
      '<button type="button" class="pill-btn' + (filter === 'all' ? ' accent' : '') + '" data-action="filter-hosp-group" data-group="all">全部卒中中心组（' + all.length + '）</button>' +
      groups.map(function (g) {
        var cnt = all.filter(function (h) { return h.group === g.key }).length
        return '<button type="button" class="pill-btn' + (filter === g.key ? ' accent' : '') + '" data-action="filter-hosp-group" data-group="' + esc(g.key) + '">' + esc(g.label) + '（' + cnt + '）</button>'
      }).join('') +
    '</div>'

    var cardsHtml = list.map(function (h) {
      var isTop1 = Number(h.rank) === 1
      var verified = Boolean(h.capabilityVerified)
      return '<div class="hosp-card' + (isTop1 ? ' primary' : '') + '" draggable="true" data-drag-hosp="' + esc(h.id) + '">' +
        '<div class="hosp-top">' +
          '<div class="hosp-title-wrap">' +
            '<span class="tag ' + (isTop1 ? 'ok' : '') + '">' + (isTop1 ? '🏠❤️ 首选送医 · TOP 1' : 'TOP ' + esc(h.rank || '—')) + '</span>' +
            '<span class="pill-tag">' + esc(groupLabelOf(h.group)) + '</span>' +
            '<h4>' + esc(h.name) + '</h4>' +
          '</div>' +
          '<div class="hosp-actions">' +
            '<button type="button" class="btn-mini" data-action="move-hosp-up" data-hosp-id="' + esc(h.id) + '" title="上移">↑</button>' +
            '<button type="button" class="btn-mini" data-action="move-hosp-down" data-hosp-id="' + esc(h.id) + '" title="下移">↓</button>' +
            '<button type="button" class="btn-mini" data-action="set-hosp-primary" data-hosp-id="' + esc(h.id) + '">❤️ 设为首选</button>' +
            '<button type="button" class="btn-mini" data-action="edit-emerg-hospital" data-hosp-id="' + esc(h.id) + '">编辑</button>' +
            '<button type="button" class="btn-mini" data-action="del-emerg-hospital" data-hosp-id="' + esc(h.id) + '">删除</button>' +
          '</div>' +
        '</div>' +
        '<div class="hosp-meta">' +
          '<span>接诊科室：<b>' + esc(h.dept || '—') + '</b></span>' +
          '<span>对接医生/卒中团队：<b>' + esc(h.doctor || '—') + '</b></span>' +
          '<span>急诊/绿道电话：<b>' + esc(h.phone || '—') + '</b></span>' +
          '<span>距家距离：<b>' + (h.distanceKm != null && h.distanceKm !== '' ? esc(h.distanceKm) + ' km' : '—') + '</b></span>' +
        '</div>' +
        (h.note ? '<p class="hosp-note">' + esc(h.note) + '</p>' : '') +
        '<div class="hosp-gate">' +
          '<label class="chk-pill' + (verified ? ' on' : '') + '">' +
            '<input type="checkbox" data-action="toggle-hosp-verify" data-hosp-id="' + esc(h.id) + '"' + (verified ? ' checked' : '') + '>' +
            '<span>🔒 防送错医院救治能力强制打勾门禁（已核实具备该组 24h CT 溶栓、CTA/DSA 取栓、卒中单元或神经外科减压能力）</span>' +
          '</label>' +
          (verified ? '<span class="tag ok">✓ 能力已核实</span>' : '<span class="tag warn">⚠️ 未打勾前不可设为首选送医</span>') +
        '</div>' +
      '</div>'
    }).join('')

    return erBannerHtml() + '<section class="card">' +
      '<div class="card-head"><div><h2>应急医院和医生（按卒中救治路径分组 · TOP 1-3 排序）</h2><p>支持按四大救治路径筛选、HTML5 拖拽卡片或点 ↑/↓ 调整 TOP 1-3 顺序并持久化至 SQLite；内置「🔒 防送错医院救治能力强制打勾门禁」，未核实救治能力不可设为「🏠❤️ 首选送医」</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-emerg-hospital">＋ 新增应急医院</button></div>' +
      pillsHtml +
      '<div class="hosp-list">' + (cardsHtml || '<p class="muted">当前分组暂无应急医院，点击右上角新增。</p>') + '</div>' +
    '</section>'
  }

  /* ---------- 3D Flip Metric Cards & One-Chart ---------- */
  function sparkSvg(rows, color) {
    if (!rows.length) return '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true"></svg>'
    var vals = rows.map(function (r) { return Number(r.value) })
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals)
    if (lo === hi) { lo -= 1; hi += 1 }
    var pts = rows.map(function (r, idx) {
      var x = rows.length === 1 ? 90 : Math.round(10 + idx * (160 / (rows.length - 1)))
      var y = Math.round(34 - ((Number(r.value) - lo) / (hi - lo)) * 26)
      return x + ',' + y
    })
    return '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true">' +
      (pts.length > 1 ? '<polyline fill="none" stroke="' + esc(color) + '" stroke-width="2" points="' + pts.join(' ') + '"/>' : '') +
      pts.map(function (p) { var xy = p.split(','); return '<circle cx="' + xy[0] + '" cy="' + xy[1] + '" r="3.2" fill="' + esc(color) + '"/>' }).join('') +
    '</svg>'
  }

  function renderFlipCard(prof, def) {
    var rows = metricSeries(prof, def.key)
    var last = rows[rows.length - 1]
    var isFlipped = Boolean(state.flipped[def.key])
    var histHtml = rows.slice(-3).reverse().map(function (r) {
      return '<li><span>' + esc(r.date) + '</span><b>' + fmtNum(r.value, def.dec) + ' ' + esc(def.unit) + '</b></li>'
    }).join('') || '<li class="muted">暂无历史记录</li>'

    return '<button type="button" class="flip-card' + (isFlipped ? ' flipped' : '') + '" data-action="flip-card" data-metric="' + esc(def.key) + '" aria-pressed="' + (isFlipped ? 'true' : 'false') + '">' +
      '<span class="flip-inner">' +
        '<span class="flip-face flip-front">' +
          '<span class="fc-head"><span class="fc-title">' + esc(def.title) + '</span><span class="tag">' + rows.length + ' 条</span></span>' +
          '<span class="fc-val"><strong>' + (last ? fmtNum(last.value, def.dec) : '待补') + '</strong><span>' + esc(def.unit) + '</span></span>' +
          sparkSvg(rows, def.color) +
          '<span class="fc-foot"><span>' + esc(last ? last.date : '未录入') + '</span><span class="fc-hint">点击翻转看明细 ↻</span></span>' +
        '</span>' +
        '<span class="flip-face flip-back">' +
          '<span class="fc-head"><span class="fc-title">' + esc(def.title) + '</span><span class="fc-hint">点击翻回 ↺</span></span>' +
          '<span class="fc-ref">' + esc(def.refText) + '</span>' +
          '<ul class="fc-hist">' + histHtml + '</ul>' +
        '</span>' +
      '</span>' +
    '</button>'
  }

  function renderDash(prof) {
    var defs = metricDefs().slice(0, 4)
    var primaries = ensureEmergencyHospitals(prof).filter(function (h) { return Number(h.rank) === 1 })
    var ivt1 = primaries.filter(function (h) { return h.group === 'stroke_ivt' })[0] || primaries[0]
    var evt1 = primaries.filter(function (h) { return h.group === 'stroke_evt' })[0] || primaries[0]

    return erBannerHtml() +
      '<section class="hero-card">' +
        '<div class="hero-top">' +
          '<div>' +
            '<div class="hero-kicker">急性缺血性卒中 · 急症五步闭环工作台（v0.2.0）</div>' +
            '<h2 class="hero-title">' + esc(prof.displayLabel) + (prof.isDemo ? ' · 合成演示' : ' · 本机档案') + '</h2>' +
            '<p class="hero-sub">' + esc(prof.summaryTag || '用于脑梗死急症识别、时间窗与出血禁忌核对、卒中中心优选及复诊资料整理。') + '</p>' +
          '</div>' +
          '<div class="hero-badges">' +
            '<span class="pill-info">最后正常时间：' + esc(prof.lkwText || '待补') + '</span>' +
            '<span class="pill-info">首选溶栓中心：' + esc(ivt1 ? ivt1.name : '待配置') + '</span>' +
            '<span class="pill-info">首选取栓中心：' + esc(evt1 ? evt1.name : '待配置') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="callout-plan"><strong>急诊与复诊交接行动提示（原话记录）</strong><p>' + esc(prof.actionPlan || '疑似卒中请立即拨打 120 急诊，切勿居家等待或自行加药。') + '</p></div>' +
      '</section>' +
      '<div class="befast-grid">' +
        '<div class="befast-item"><b>B · 平衡</b><span>突然走路不稳、失去平衡或协调困难</span></div>' +
        '<div class="befast-item"><b>E · 眼睛</b><span>突然单眼或双眼视物模糊、复视或偏盲</span></div>' +
        '<div class="befast-item"><b>F · 面部</b><span>微笑时一侧面部下垂、口角歪斜或麻木</span></div>' +
        '<div class="befast-item"><b>A · 手臂</b><span>双臂平举时一侧手臂突然无力下垂或麻木</span></div>' +
        '<div class="befast-item"><b>S · 言语</b><span>说话含混不清、找词困难或听不懂他人说话</span></div>' +
        '<div class="befast-item"><b>T · 时间</b><span>立即拨打 120 并记下最后正常时间（LKW）</span></div>' +
      '</div>' +
      '<section class="card">' +
        '<div class="card-head"><div><h2>急症五步闭环快捷入口</h2><p>按卒中急救优先级直达五大核心工作区</p></div></div>' +
        '<div class="action-grid">' +
          '<button type="button" class="action-tile" data-action="open-er-card"><strong>① 🚑 急诊医生 30 秒接手卡</strong><span>一键呈现 5 框核心交接卡与首选卒中中心</span></button>' +
          '<button type="button" class="action-tile" data-action="go-page" data-to="pathways"><strong>② 四大卒中救治路径与 6 维对比</strong><span>静脉溶栓 / 机械取栓 / 卒中单元 / 去骨瓣减压</span></button>' +
          '<button type="button" class="action-tile" data-action="jump-hospitals" data-group="all"><strong>③ 应急医院与卒中中心 TOP 1-3</strong><span>拖拽排序 + 🔒 防送错医院能力强制打勾门禁</span></button>' +
          '<button type="button" class="action-tile" data-action="go-page" data-to="scores"><strong>④ GBS 级统一多维评分工作台</strong><span>BE-FAST + NIHSS + 4.5h/6h/24h 时间窗与禁忌</span></button>' +
        '</div>' +
      '</section>' +
      '<section class="card">' +
        '<div class="card-head"><div><h2>核心卒中监测 3D 翻转指标卡（点击翻转查看参考口径与历史）</h2><p>汇总 NIHSS、血压与血糖纵向记录，供急诊与复诊对照</p></div>' +
        '<div class="toolbar"><button type="button" class="btn-ghost" data-action="go-page" data-to="metrics">查看全部 8 项指标</button><button type="button" class="btn-primary" data-action="add-metric">＋ 记录新指标</button></div></div>' +
        '<div class="flip-grid">' + defs.map(function (d) { return renderFlipCard(prof, d) }).join('') + '</div>' +
      '</section>'
  }

  function renderMetrics(prof) {
    return '<section class="card">' +
      '<div class="card-head"><div><h2>全部 8 项脑梗死随访指标（3D 翻转卡片）</h2><p>点击任意卡片翻转查看临床参考边界与最近 3 次记录</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-metric">＋ 登记新指标值</button></div>' +
      '<div class="flip-grid">' + metricDefs().map(function (d) { return renderFlipCard(prof, d) }).join('') + '</div>' +
    '</section>'
  }

  function renderChart(prof) {
    var defs = metricDefs()
    var pickedDefs = defs.filter(function (d) { return state.selMetrics.indexOf(d.key) >= 0 })
    var dateSet = {}
    pickedDefs.forEach(function (d) {
      metricSeries(prof, d.key).forEach(function (r) { dateSet[r.date] = true })
    })
    var dates = Object.keys(dateSet).sort()
    var w = 860, h = 280, padL = 46, padR = 24, padT = 20, padB = 34
    var xOf = function (date) {
      var idx = dates.indexOf(date)
      if (dates.length <= 1) return Math.round(w / 2)
      return Math.round(padL + idx * ((w - padL - padR) / (dates.length - 1)))
    }
    var curves = pickedDefs.map(function (d) {
      var rows = metricSeries(prof, d.key)
      if (!rows.length) return ''
      var vals = rows.map(function (r) { return Number(r.value) })
      var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals)
      if (lo === hi) { lo -= 1; hi += 1 }
      var pts = rows.map(function (r) {
        var x = xOf(r.date)
        var y = Math.round(h - padB - ((Number(r.value) - lo) / (hi - lo)) * (h - padT - padB))
        return { x: x, y: y, r: r }
      })
      var dAttr = pts.map(function (p, i) { return (i === 0 ? 'M ' : 'L ') + p.x + ' ' + p.y }).join(' ')
      return '<path class="curve-path" d="' + dAttr + '" stroke="' + esc(d.color) + '" stroke-width="2.5"></path>' +
        pts.map(function (p) {
          return '<circle class="chart-dot" cx="' + p.x + '" cy="' + p.y + '" r="4.8" fill="' + esc(d.color) + '"><title>' + esc(d.title + ' · ' + p.r.date + '：' + p.r.value + ' ' + d.unit) + '</title></circle>'
        }).join('')
    }).join('')

    var axisLabels = dates.map(function (dt) {
      return '<text x="' + xOf(dt) + '" y="' + (h - 10) + '" text-anchor="middle" fill="#736065" font-size="11">' + esc(dt) + '</text>'
    }).join('')

    return '<section class="card">' +
      '<div class="card-head"><div><h2>多指标一图秀（归一化趋势叠加 · 最多同时选 4 项）</h2><p>按各自数值区间归一化叠画，直观对比 NIHSS、血压、血糖与血脂变化节奏</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-metric">＋ 登记新指标值</button></div>' +
      '<div class="metric-picker">' + defs.map(function (d) {
        var on = state.selMetrics.indexOf(d.key) >= 0
        return '<label class="chk-pill' + (on ? ' on' : '') + '"><input type="checkbox" data-pick-metric="' + esc(d.key) + '"' + (on ? ' checked' : '') + '><span class="dot" style="background:' + esc(d.color) + '"></span><span>' + esc(d.title) + '</span></label>'
      }).join('') + '</div>' +
      '<div class="chart-legend">' + pickedDefs.map(function (d) {
        var rows = metricSeries(prof, d.key)
        var last = rows[rows.length - 1]
        return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(d.title) + '</b> ' + (last ? (fmtNum(last.value, d.dec) + ' ' + esc(d.unit)) : '待补') + '</span>'
      }).join('') + '</div>' +
      '<div class="chart-wrap"><svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="卒中多指标趋势图">' +
        '<line x1="' + padL + '" y1="' + padT + '" x2="' + (w - padR) + '" y2="' + padT + '" stroke="#f0e4e6" stroke-dasharray="4 4"/>' +
        '<line x1="' + padL + '" y1="' + Math.round((padT + h - padB) / 2) + '" x2="' + (w - padR) + '" y2="' + Math.round((padT + h - padB) / 2) + '" stroke="#f0e4e6" stroke-dasharray="4 4"/>' +
        '<line x1="' + padL + '" y1="' + (h - padB) + '" x2="' + (w - padR) + '" y2="' + (h - padB) + '" stroke="#d5bcc0"/>' +
        curves + axisLabels +
      '</svg></div>' +
      '<p class="chart-note">纵轴按各指标自身记录区间归一化展示，悬停圆点可查看精确日期与原值。</p>' +
    '</section>'
  }

  function renderRecords(prof, sub) {
    if (sub === 'hospitals') return renderEmergencyHospitals(prof)
    if (sub === 'questions') {
      var qs = prof.questions || []
      var pubQs = qs.filter(function (q) { return !q.isPrivate })
      var privQs = qs.filter(function (q) { return q.isPrivate })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>复诊待问神经内科/卒中医生清单（公开区 · ' + pubQs.length + ' 条）</h2><p>勾选后可一键送到 AI 整理成脱敏交接草稿（私密区记录严格排除）</p></div>' +
        '<div class="toolbar"><button type="button" class="btn-ghost" data-action="add-question">＋ 新增复诊问题</button><button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理交接草稿</button></div></div>' +
        '<ul class="list">' + (pubQs.map(function (q) {
          return '<li><div><strong>' + esc(q.questionText) + '</strong><small>状态：' + esc(q.state || 'draft') + ' · 更新于 ' + esc(q.updatedAt || '—') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无公开复诊问题</li>') + '</ul>' +
        '<h3 class="sub-h3">私密随记区（is_private=1 · 三出口隔离 · ' + privQs.length + ' 条）</h3>' +
        '<ul class="list">' + (privQs.map(function (q) {
          return '<li><div><strong>' + esc(q.questionText) + '</strong> <span class="tag warn">🔒 私密隔离</span><small>不会出现在急诊接手卡、复诊导出或 AI 对话草稿中</small></div></li>'
        }).join('') || '<li class="muted">暂无私密记录</li>') + '</ul>' +
      '</section>'
    }
    var docs = prof.documents || []
    return '<section class="card">' +
      '<div class="card-head"><div><h2>卒中影像原话、在用药物与本机资料原件（' + docs.length + ' 份）</h2><p>保留医院原始报告措辞，工作台不改医嘱、不自动下医学判断</p></div></div>' +
      '<div class="kv-grid">' +
        '<div class="kv-item"><span>头颅 CT / CTA / MRI 原话摘录</span><strong>' + esc(prof.imagingVerbatim || '暂未登记') + '</strong></div>' +
        '<div class="kv-item"><span>既往病史与出血/抗凝背景</span><strong>' + esc(prof.historyVerbatim || '暂未登记') + '</strong></div>' +
        '<div class="kv-item"><span>当前在用药物原话</span><strong>' + esc((prof.meds || []).map(function (m) { return m.name }).join('；') || '暂未登记') + '</strong></div>' +
      '</div>' +
      '<h3 class="sub-h3">已索引原件清单</h3>' +
      '<ul class="list">' + (docs.map(function (d) {
        return '<li><div><strong>' + esc(d.displayLabel) + '</strong> <span class="tag">' + esc(d.reviewState || 'unreviewed') + '</span><small>日期：' + esc(d.documentDate || '未标注') + ' · 类型：' + esc(d.documentKind || 'other') + ' · 路径：' + esc(d.relativePath || '—') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无原件记录</li>') + '</ul>' +
    '</section>'
  }

  function renderTrials() {
    var kw = state.trialKeyword.trim().toLowerCase()
    var list = (state.trialRecords || []).filter(function (r) {
      return !kw || JSON.stringify(r).toLowerCase().includes(kw)
    })
    return '<section class="card">' +
      '<div class="card-head"><div><h2>急性缺血性卒中公开临床研究快照（共 ' + esc(state.trialTotal) + ' 项 · 快照日期 ' + esc(state.trialSnapshotDate) + '）</h2><p>数据来自 ClinicalTrials.gov 公开离线快照（登记状态未实时核实）；本工作台只做关键词检索与官方链接展示，不计算入选或匹配指标</p></div></div>' +
      '<div class="toolbar"><input id="trial-kw" type="search" value="' + esc(state.trialKeyword) + '" placeholder="按 NCT 编号、标题、研究阶段或关键词筛选（例如 thrombectomy / tenecteplase）"></div>' +
      '<div class="trial-list">' + (list.slice(0, 20).map(function (r) {
        return '<article class="trial-card">' +
          '<div class="tc-head"><span class="pill-tag">' + esc(r.registryId) + '</span><span class="tag">' + esc(r.recruitmentStatus || '未核实') + '</span>' + (r.phaseText ? '<span class="tag">' + esc(r.phaseText) + '</span>' : '') + '</div>' +
          '<h3>' + esc(r.briefTitle) + '</h3>' +
          '<p class="tc-meta">研究领域：' + esc(r.conditionText || '缺血性卒中') + ' · 首次公开：' + esc(r.firstPostedDate || '—') + '</p>' +
          '<div class="tc-foot"><span>状态：离线快照未核实</span><a href="' + esc(r.registryUrl) + '" target="_blank" rel="noopener noreferrer">查看官方登记页 ↗</a></div>' +
        '</article>'
      }).join('') || '<p class="muted">当前离线模式尚未加载试验明细或未匹配到关键词；启动本机服务后自动加载全部 ' + esc(state.trialTotal) + ' 条公开记录。</p>') + '</div>' +
    '</section>'
  }

  function renderSettings() {
    return '<section class="card">' +
      '<div class="card-head"><div><h2>隐私、资料目录与显示偏好</h2><p>本机 SQLite 持久化（cerebral-infarction.sqlite），禁止使用主目录本身、桌面、下载根目录或 /tmp 作为资料目录</p></div></div>' +
      '<div class="kv-grid">' +
        '<div class="kv-item"><span>当前患者资料目录</span><strong>' + esc(state.dataDirText) + '</strong></div>' +
        '<div class="kv-item"><span>数据库与冻结契约</span><strong>schema v2（0001 冻结未改 · 扩展事实存于 profile_facts / app_setting）</strong></div>' +
        '<div class="kv-item"><span>私密三出口隔离</span><strong>已开启（急诊接手卡 / 复诊导出 / AI 草稿均排除 is_private=1）</strong></div>' +
      '</div>' +
      '<div class="toolbar">' +
        '<button type="button" class="btn-ghost" data-action="cycle-theme">切换视觉主题（当前：' + esc(THEMES[state.themeIdx]) + '）</button>' +
        '<button type="button" class="btn-ghost" data-action="toggle-font">' + (state.largeFont ? '恢复标准字号' : '开启适老大字模式') + '</button>' +
      '</div>' +
    '</section>'
  }

  /* ---------- Dialog & Topbar Red ER 30s Handoff Card ---------- */
  function openDialog(title, bodyHtml, onSubmit, submitLabel) {
    var dlg = $('#dialog'), t = $('#dialog-title'), b = $('#dialog-body'), form = $('#dialog-form'), subBtn = $('#dialog-submit')
    if (!dlg || !form) return
    t.textContent = title
    b.innerHTML = bodyHtml
    if (subBtn) subBtn.textContent = submitLabel || '保存'
    form.onsubmit = function (ev) {
      ev.preventDefault()
      var fd = new FormData(form)
      var obj = {}
      fd.forEach(function (v, k) { obj[k] = v })
      onSubmit(obj)
      dlg.close()
    }
    dlg.showModal()
  }

  function openErCardModal(prof) {
    var inp = activeScoreInputs(prof)
    var scores = computeUnifiedScores(inp)
    var primaries = ensureEmergencyHospitals(prof).filter(function (h) { return Number(h.rank) === 1 })
    var er1 = primaries.filter(function (h) { return h.group === 'stroke_ivt' })[0] || primaries[0]
    var medText = (prof.meds || []).map(function (m) { return m.name + '（' + (m.schedule || '') + '）' }).join('；')

    var plainSummary = [
      '【急诊医生 30 秒接手卡 · 脑梗死工作台 v0.2.0】',
      '1) 患者与最后正常时间（LKW）：' + prof.displayLabel + (prof.ageYears ? '（' + prof.ageYears + '岁）' : '') + ' · ' + (prof.lkwText || '待补') + '（距评估 ' + (inp.lkwHours || '待补') + ' 小时）',
      '2) BE-FAST 与 NIHSS 参考：BE-FAST ' + scores.befast.hits + '/5（' + scores.befast.band + '）；NIHSS 参考 ' + scores.nihss.band,
      '3) 血压/血糖与出血禁忌核对：血压 ' + scores.window.bpVal + ' · 血糖 ' + (inp.glucose || '待补') + ' mmol/L · ' + scores.window.contraSummary,
      '4) 既往史与头颅影像原话：' + (prof.historyVerbatim || '待补') + ' | ' + (prof.imagingVerbatim || '待补'),
      '5) 首选送医卒中中心（TOP 1）：' + (er1 ? (er1.name + ' · ' + er1.dept + ' · ' + er1.doctor + ' · ' + er1.phone) : '未配置首选卒中中心'),
      '在用药物：' + (medText || '暂未登记')
    ].join('\n')

    var bodyHtml = '<div class="er-card-modal">' +
      '<div class="er-banner">🚨 疑似急性脑卒中请立即拨打 120 并启动卒中绿色通道！以下为脱敏客观 30 秒交接卡（不含私密记录，不作临床判断）：</div>' +
      '<div class="kv-grid er-grid5">' +
        '<div class="kv-item"><span>① 患者与最后正常时间（LKW）</span><strong>' + esc(prof.displayLabel) + (prof.ageYears ? ' · ' + esc(prof.ageYears) + '岁' : '') + '</strong><small>LKW：' + esc(prof.lkwText || '待补') + '<br>发现时间：' + esc(prof.discoveredText || '待补') + '</small></div>' +
        '<div class="kv-item"><span>② BE-FAST 识别与 NIHSS 参考</span><strong>BE-FAST ' + esc(scores.befast.hits) + ' / 5 · NIHSS ' + esc(scores.nihss.missing === 7 ? '待补' : (scores.nihss.sum + ' 分')) + '</strong><small>' + esc(scores.befast.band) + '<br>' + esc(scores.window.lkwHint) + '</small></div>' +
        '<div class="kv-item"><span>③ 血压/血糖与抗凝出血禁忌核对</span><strong>血压 ' + esc(scores.window.bpVal) + ' · 血糖 ' + esc(inp.glucose ? inp.glucose + ' mmol/L' : '待补') + '</strong><small>' + esc(scores.window.contraSummary) + '</small></div>' +
        '<div class="kv-item"><span>④ 既往病史与头颅影像原话</span><strong>' + esc(prof.historyVerbatim || '暂未登记既往病史') + '</strong><small>' + esc(prof.imagingVerbatim || '暂未登记影像原话') + '</small></div>' +
        '<div class="kv-item"><span>⑤ 首选送医卒中中心（TOP 1）</span><strong>' + (er1 ? esc(er1.name) : '未设置首选送医') + '</strong><small>' + (er1 ? esc((er1.dept || '') + ' · ' + (er1.doctor || '') + ' · ' + (er1.phone || '')) : '请前往「应急医院与资料」配置并核实能力') + '</small></div>' +
      '</div>' +
      '<div class="er-block"><strong>当前在用药物（尤其核对抗凝/抗板与降压药）</strong><p>' + esc(medText || '暂未登记在用药物') + '</p></div>' +
      '<div class="er-block"><strong>急诊与复诊交接行动提示原话</strong><p>' + esc(prof.actionPlan || '暂未登记行动提示原话') + '</p></div>' +
      '<div class="er-block"><strong>🏠❤️ 各救治路径首选卒中中心（TOP 1）</strong>' +
        (primaries.length
          ? '<ul>' + primaries.map(function (h) {
              return '<li><span class="tag ok">' + esc(groupLabelOf(h.group)) + '</span> <strong>' + esc(h.name) + '</strong> · ' + esc(h.dept || '') + ' · ' + esc(h.doctor || '') + ' · <b>' + esc(h.phone || '') + '</b>' + (h.capabilityVerified ? ' <span class="tag ok">✓ 能力已核</span>' : ' <span class="tag warn">⚠️ 未核能力</span>') + '</li>'
            }).join('') + '</ul>'
          : '<p class="muted">暂未配置首选卒中中心，请前往「应急医院和医生」配置。</p>') +
      '</div>' +
    '</div>'

    openDialog('🚑 急诊医生 30 秒接手卡（急性脑梗死）', bodyHtml, function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(plainSummary).then(function () {
          showToast('已复制 30 秒急诊交接摘要到剪贴板')
        }).catch(function () {
          showToast('已展示 30 秒急诊接手卡')
        })
      } else {
        showToast('已展示 30 秒急诊接手卡')
      }
    }, '复制 30 秒交接摘要')
  }

  /* ---------- Persistence Bridge (SQLite via /api/cerebral-infarction-workbench/*) ---------- */
  function persistRecord(kind, payload, localApply) {
    var prof = currentProfile()
    if (localApply) localApply(prof)
    render()
    if (window.CEREBRAL_LIVE_API && window.CEREBRAL_API_BASE) {
      fetch(window.CEREBRAL_API_BASE + '/records', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: kind, subjectId: prof.id, payload: payload })
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        showToast('已持久化写入本机 SQLite 数据库')
      }).catch(function () {
        showToast('已在当前页面更新（离线/未配置资料目录态）')
      })
    } else {
      showToast('已保存至当前演示档案')
    }
  }

  function saveUnifiedScoreData(prof, inp) {
    var savedCopy = Object.assign({}, inp)
    state.scoreDraft = savedCopy
    state.scoreSynced = true
    persistRecord('unified_score', { inputs: savedCopy }, function (p) {
      p.scoreInputs = Object.assign({}, savedCopy)
      var res = computeUnifiedScores(savedCopy)
      var dt = savedCopy.date || (data().TODAY || '2026-12-02')
      if (res.nihss.missing < 7) p.metrics = (p.metrics || []).concat([{ metricKey: 'NIHSS_SCORE', date: dt, value: res.nihss.sum, unit: '分', note: '统一评分联动保存' }])
      if (numOrNull(savedCopy.sbp) != null) p.metrics = (p.metrics || []).concat([{ metricKey: 'SBP_MMHG', date: dt, value: Number(savedCopy.sbp), unit: 'mmHg', note: '统一评分联动保存' }])
      if (numOrNull(savedCopy.glucose) != null) p.metrics = (p.metrics || []).concat([{ metricKey: 'GLUCOSE_MMOL', date: dt, value: Number(savedCopy.glucose), unit: 'mmol/L', note: '统一评分联动保存' }])
    })
  }

  function postDraftToAgent(prompt) {
    if (window.parent !== window) {
      try {
        window.parent.postMessage({ type: 'cerebral-infarction-workbench:agent-draft', prompt: prompt }, window.location.origin)
        showToast('已将脱敏复诊草稿送到 DSH 原生对话输入框（不自动发送）')
        return
      } catch (_) {}
    }
    var pane = $('#agent-pane'), split = $('#agent-splitter'), input = $('#agent-input')
    if (pane) pane.classList.remove('collapsed')
    if (split) split.classList.remove('collapsed')
    state.agentOpen = true
    if (input) { input.value = prompt; input.focus() }
    showToast('已将脱敏复诊草稿填入右侧对话输入框（仅填不发）')
  }

  /* ---------- Action Dispatcher ---------- */
  function handleAction(act, el) {
    var prof = currentProfile()
    var today = data().TODAY || '2026-12-02'

    if (act === 'go-page') {
      var to = el.getAttribute('data-to')
      if (to) { state.page = to; render() }
      return
    }
    if (act === 'open-er-card') { openErCardModal(prof); return }
    if (act === 'select-pathway') {
      var pwKey = el.getAttribute('data-pathway')
      if (pwKey && pwKey !== state.selectedPathway) { state.selectedPathway = pwKey; render() }
      return
    }
    if (act === 'jump-hospitals') {
      state.hospGroupFilter = el.getAttribute('data-group') || 'all'
      state.page = 'records'
      state.sub.records = 'hospitals'
      render()
      return
    }
    if (act === 'filter-hosp-group') {
      state.hospGroupFilter = el.getAttribute('data-group') || 'all'
      render()
      return
    }
    if (act === 'flip-card') {
      var mk = el.getAttribute('data-metric')
      if (mk) { state.flipped[mk] = !state.flipped[mk]; render() }
      return
    }
    if (act === 'score-mode') {
      state.scoreMode = el.getAttribute('data-mode') === 'voice' ? 'voice' : 'manual'
      render()
      return
    }
    if (act === 'fill-voice-score-demo') {
      state.voiceDraftText = VOICE_SCORE_DEMO
      render()
      return
    }
    if (act === 'parse-save-voice-score') {
      var vEl = $('#voice-score-input')
      var vTxt = vEl ? vEl.value : state.voiceDraftText
      if (!String(vTxt || '').trim()) { showToast('请先输入或填入急诊口述摘要'); return }
      state.voiceDraftText = vTxt
      var parsed = parseVoiceScoreText(vTxt, activeScoreInputs(prof))
      state.scoreMode = 'manual'
      saveUnifiedScoreData(prof, parsed)
      return
    }
    if (act === 'save-unified-score') {
      saveUnifiedScoreData(prof, activeScoreInputs(prof))
      return
    }
    if (act === 'reset-unified-score') {
      state.scoreDraft = defaultScoreInputs(prof)
      state.scoreSynced = true
      render()
      showToast('已恢复档案已存评分输入')
      return
    }
    if (act === 'toggle-hosp-verify') {
      var hid = el.getAttribute('data-hosp-id')
      var hs = ensureEmergencyHospitals(prof)
      for (var i = 0; i < hs.length; i++) if (hs[i].id === hid) hs[i].capabilityVerified = Boolean(el.checked)
      persistRecord('emergency_hospitals', { hospitals: hs })
      return
    }
    if (act === 'set-hosp-primary') {
      var pid = el.getAttribute('data-hosp-id')
      var plist = ensureEmergencyHospitals(prof)
      var target = null
      for (var pi = 0; pi < plist.length; pi++) if (plist[pi].id === pid) target = plist[pi]
      if (!target) return
      if (!target.capabilityVerified) {
        showToast('请先勾选「🔒 防送错医院救治能力强制打勾门禁」再设为首选送医！')
        return
      }
      var sameGroup = plist.filter(function (h) { return h.group === target.group && h.id !== target.id })
        .sort(function (a, b) { return Number(a.rank || 99) - Number(b.rank || 99) })
      target.rank = 1
      sameGroup.forEach(function (h, idx) { h.rank = idx + 2 })
      persistRecord('emergency_hospitals', { hospitals: plist })
      return
    }
    if (act === 'move-hosp-up' || act === 'move-hosp-down') {
      var mid = el.getAttribute('data-hosp-id')
      var allH = ensureEmergencyHospitals(prof)
      var curH = null
      for (var mi = 0; mi < allH.length; mi++) if (allH[mi].id === mid) curH = allH[mi]
      if (!curH) return
      var grpList = allH.filter(function (h) { return h.group === curH.group })
        .sort(function (a, b) { return Number(a.rank || 99) - Number(b.rank || 99) })
      var pos = grpList.indexOf(curH)
      var swapPos = act === 'move-hosp-up' ? pos - 1 : pos + 1
      if (swapPos < 0 || swapPos >= grpList.length) return
      if (swapPos === 0 && !curH.capabilityVerified) {
        showToast('未勾选「🔒 防送错医院救治能力强制打勾门禁」前不可移至 TOP 1 首选送医！')
        return
      }
      var tmp = grpList[pos]
      grpList[pos] = grpList[swapPos]
      grpList[swapPos] = tmp
      grpList.forEach(function (h, idx) { h.rank = idx + 1 })
      persistRecord('emergency_hospitals', { hospitals: allH })
      return
    }
    if (act === 'del-emerg-hospital') {
      var did = el.getAttribute('data-hosp-id')
      var delItem = null
      prof.emergencyHospitals = ensureEmergencyHospitals(prof).filter(function (h) {
        if (h.id === did) { delItem = h; return false }
        return true
      })
      if (delItem) normalizeGroupRanks(prof, delItem.group)
      persistRecord('emergency_hospitals', { hospitals: prof.emergencyHospitals })
      return
    }
    if (act === 'add-emerg-hospital' || act === 'edit-emerg-hospital') {
      var isEdit = act === 'edit-emerg-hospital'
      var editId = isEdit ? el.getAttribute('data-hosp-id') : ''
      var existing = null
      if (isEdit) {
        var curList = ensureEmergencyHospitals(prof)
        for (var ei = 0; ei < curList.length; ei++) if (curList[ei].id === editId) existing = curList[ei]
      }
      var initGrp = existing ? existing.group : (state.hospGroupFilter !== 'all' ? state.hospGroupFilter : 'stroke_ivt')
      var grpOpts = hospitalGroups().map(function (g) {
        return '<option value="' + esc(g.key) + '"' + (g.key === initGrp ? ' selected' : '') + '>' + esc(g.label) + '</option>'
      }).join('')
      openDialog(isEdit ? '编辑应急卒中中心与医生' : '新增应急卒中中心与医生',
        '<label class="fld"><span>救治路径分组 *</span><select name="group">' + grpOpts + '</select></label>' +
        '<label class="fld"><span>医院名称 *</span><input name="name" required value="' + esc(existing ? existing.name : '') + '" placeholder="如：示范高级卒中中心（急诊溶栓绿道）"></label>' +
        '<label class="fld"><span>接诊科室</span><input name="dept" value="' + esc(existing ? existing.dept : '') + '" placeholder="如：急诊神经科 / 神经介入科 / NICU"></label>' +
        '<label class="fld"><span>对接医生/团队</span><input name="doctor" value="' + esc(existing ? existing.doctor : '') + '" placeholder="如：林致远 主任医师"></label>' +
        '<label class="fld"><span>急诊/绿道电话</span><input name="phone" value="' + esc(existing ? existing.phone : '') + '" placeholder="如：010-81001120"></label>' +
        '<label class="fld"><span>距家距离 (km)</span><input name="distanceKm" type="number" step="0.1" value="' + esc(existing && existing.distanceKm != null ? existing.distanceKm : '') + '" placeholder="如：3.2"></label>' +
        '<label class="fld"><span>救治能力与绿色通道备注</span><input name="note" value="' + esc(existing ? existing.note : '') + '" placeholder="如：24h 头颅 CT + 溶栓/取栓绿道"></label>' +
        '<label class="chk-pill"><input type="checkbox" name="capabilityVerified" value="1"' + (existing && existing.capabilityVerified ? ' checked' : '') + '><span>🔒 已核实该院具备对应卒中救治能力（防送错医院门禁）</span></label>',
        function (v) {
          var hsList = ensureEmergencyHospitals(prof)
          if (isEdit && existing) {
            var oldGrp = existing.group
            existing.group = v.group
            existing.name = String(v.name || '').trim()
            existing.dept = v.dept || ''
            existing.doctor = v.doctor || ''
            existing.phone = v.phone || ''
            existing.distanceKm = v.distanceKm !== '' ? Number(v.distanceKm) : null
            existing.note = v.note || ''
            existing.capabilityVerified = Boolean(v.capabilityVerified)
            if (oldGrp !== v.group) {
              normalizeGroupRanks(prof, oldGrp)
              existing.rank = hsList.filter(function (h) { return h.group === v.group }).length
            }
          } else {
            var newRank = hsList.filter(function (h) { return h.group === v.group }).length + 1
            hsList.push({
              id: 'eh-' + Date.now().toString(36),
              group: v.group,
              rank: newRank,
              name: String(v.name || '').trim(),
              dept: v.dept || '',
              doctor: v.doctor || '',
              phone: v.phone || '',
              distanceKm: v.distanceKm !== '' ? Number(v.distanceKm) : null,
              capabilityVerified: Boolean(v.capabilityVerified),
              note: v.note || ''
            })
          }
          normalizeGroupRanks(prof, v.group)
          persistRecord('emergency_hospitals', { hospitals: hsList })
        })
      return
    }
    if (act === 'create-subject') {
      openDialog('新建患者档案（本机独立档案）',
        '<label class="fld"><span>档案显示名称 *</span><input name="displayLabel" required placeholder="如：张先生（本机档案）"></label>' +
        '<label class="fld"><span>记录角色</span><select name="subjectRole"><option value="self">本人</option><option value="care_recipient">家属/照护对象</option></select></label>',
        function (v) {
          var label = String(v.displayLabel || '').trim()
          if (!label) return
          var role = v.subjectRole === 'care_recipient' ? 'care_recipient' : 'self'
          if (window.CEREBRAL_LIVE_API && window.CEREBRAL_API_BASE) {
            fetch(window.CEREBRAL_API_BASE + '/subjects', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ displayLabel: label, subjectRole: role })
            }).then(function (r) { return r.json() }).then(function (res) {
              if (res && res.subject) {
                var nextProf = {
                  id: res.subject.id, displayLabel: res.subject.displayLabel, subjectRole: res.subject.subjectRole, isDemo: false,
                  summaryTag: '本机真实患者档案（新建）', lkwText: '待补', discoveredText: '待补',
                  imagingVerbatim: '待补充医院原件', historyVerbatim: '待补充', actionPlan: '疑似卒中请立即拨打 120 急诊。',
                  meds: [], metrics: [], scoreInputs: {}, emergencyHospitals: (res.bootstrap && res.bootstrap.facts && res.bootstrap.facts.emergency_hospitals) || [], documents: [], questions: [], acuteEvents: []
                }
                data().profiles.push(nextProf)
                state.profileId = nextProf.id
                state.scoreDraft = null
                render()
                showToast('已在 SQLite 创建本机档案：' + label)
              }
            }).catch(function () { showToast('新建档案请求失败，请检查资料目录配置') })
          } else {
            var localId = 'local-' + Date.now().toString(36)
            data().profiles.push({
              id: localId, displayLabel: label, subjectRole: role, isDemo: false,
              summaryTag: '本地临时演示档案', lkwText: '待补', discoveredText: '待补',
              imagingVerbatim: '待补充', historyVerbatim: '待补充', actionPlan: '疑似卒中请立即拨打 120。',
              meds: [], metrics: [], scoreInputs: {}, emergencyHospitals: [], documents: [], questions: [], acuteEvents: []
            })
            state.profileId = localId
            state.scoreDraft = null
            render()
            showToast('已创建演示档案：' + label)
          }
        })
      return
    }
    if (act === 'add-metric') {
      var opts = metricDefs().map(function (d) { return '<option value="' + esc(d.key) + '">' + esc(d.title) + (d.unit ? ' (' + esc(d.unit) + ')' : '') + '</option>' }).join('')
      openDialog('登记新卒中随访指标',
        '<label class="fld"><span>指标项目</span><select name="metricKey">' + opts + '</select></label>' +
        '<label class="fld"><span>测量日期</span><input type="date" name="date" value="' + esc(today) + '"></label>' +
        '<label class="fld"><span>数值 *</span><input type="number" step="0.01" name="value" required placeholder="输入数值"></label>' +
        '<label class="fld"><span>来源/备注</span><input name="note" placeholder="如：门诊复测 / 居家晨起记录"></label>',
        function (v) {
          var d = defOf(v.metricKey)
          var rec = { metricKey: v.metricKey, date: v.date || today, value: Number(v.value), unit: d ? d.unit : '', note: v.note || '手工登记' }
          persistRecord('metric', rec, function (p) { p.metrics = (p.metrics || []).concat([rec]) })
        })
      return
    }
    if (act === 'add-question') {
      openDialog('新增复诊待问问题',
        '<label class="fld"><span>问题内容 *</span><textarea name="questionText" required placeholder="例如：请医生结合本次头颅 MRI 解释二级预防复查周期"></textarea></label>' +
        '<label class="chk-pill"><input type="checkbox" name="isPrivate" value="1"><span>🔒 标记为私密记录（不进入接手卡与 AI 草稿）</span></label>',
        function (v) {
          var qText = String(v.questionText || '').trim()
          if (!qText) return
          persistRecord('question', { questionText: qText, isPrivate: Boolean(v.isPrivate) }, function (p) {
            p.questions = [{ id: 'q-' + Date.now().toString(36), questionText: qText, state: 'draft', isPrivate: Boolean(v.isPrivate), updatedAt: today }].concat(p.questions || [])
          })
        })
      return
    }
    if (act === 'save-acute-handoff') {
      var formEl = $('#handoff-event-form')
      if (!formEl) return
      var fd = new FormData(formEl)
      var tps = []
      if (fd.get('lkwTime')) tps.push({ timeKind: 'last_known_well', precision: 'exact', value: String(fd.get('lkwTime')) })
      if (fd.get('firstObservedTime')) tps.push({ timeKind: 'first_observed', precision: 'exact', value: String(fd.get('firstObservedTime')) })
      var payload = { reporterRole: String(fd.get('reporterRole') || 'caregiver'), timepoints: tps, observations: [] }
      persistRecord('acute_event', payload, function (p) {
        p.acuteEvents = [{ id: 'ev-' + Date.now().toString(36), state: 'handed_off', reporterRole: payload.reporterRole, createdAt: new Date().toISOString() }].concat(p.acuteEvents || [])
      })
      return
    }
    if (act === 'draft-visit') {
      var pubQs = (prof.questions || []).filter(function (q) { return !q.isPrivate }).map(function (q, i) { return (i + 1) + '. ' + q.questionText }).join('\n')
      postDraftToAgent('请帮我把以下脑梗死复诊资料整理成简明提问提纲（只汇总事实，不做诊断或用药建议）：\n档案：' + prof.displayLabel + '\n影像原话：' + (prof.imagingVerbatim || '未提供') + '\n待问清单：\n' + (pubQs || '暂无'))
      return
    }
    if (act === 'cycle-theme') {
      state.themeIdx = (state.themeIdx + 1) % THEMES.length
      document.documentElement.setAttribute('data-theme', THEMES[state.themeIdx])
      render()
      return
    }
    if (act === 'toggle-font') {
      state.largeFont = !state.largeFont
      document.body.classList.toggle('large', state.largeFont)
      render()
    }
  }

  /* ---------- Main Render ---------- */
  function render() {
    var prof = currentProfile()
    var sel = $('#profile-select')
    if (sel) {
      sel.innerHTML = (data().profiles || []).map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (p.id === prof.id ? ' selected' : '') + '>' + esc(p.displayLabel) + '</option>'
      }).join('')
    }
    var meta = $('#profile-meta')
    if (meta) meta.textContent = prof.summaryTag || ''

    var nav = $('#nav')
    if (nav) {
      nav.innerHTML = NAV.map(function (item) {
        return '<button type="button" class="nav-btn' + (state.page === item.key ? ' active' : '') + '" data-action="go-page" data-to="' + esc(item.key) + '"><span>' + esc(item.title) + '</span><small>' + esc(item.sub) + '</small></button>'
      }).join('')
    }

    var curNav = NAV[0]
    for (var i = 0; i < NAV.length; i++) if (NAV[i].key === state.page) curNav = NAV[i]
    if ($('#page-title')) $('#page-title').textContent = curNav.title
    if ($('#page-sub')) $('#page-sub').textContent = curNav.sub

    var subs = SUBTABS[state.page] || []
    var subKey = subs.length ? (state.sub[state.page] || subs[0].key) : ''
    var subBar = $('#subtabs')
    if (subBar) {
      subBar.innerHTML = subs.map(function (s) {
        var active = s.key === subKey
        return '<button type="button" class="subtab' + (active ? ' active' : '') + '" role="tab" aria-selected="' + (active ? 'true' : 'false') + '" data-subtab="' + esc(s.key) + '">' + esc(s.label) + '</button>'
      }).join('')
    }

    var html = ''
    if (state.page === 'dash') html = renderDash(prof)
    else if (state.page === 'pathways') html = subKey === 'handoff' ? renderHandoffForm(prof) : renderModalityCards(prof)
    else if (state.page === 'scores') html = renderUnifiedScores(prof)
    else if (state.page === 'metrics') html = renderMetrics(prof)
    else if (state.page === 'chart') html = renderChart(prof)
    else if (state.page === 'records') html = renderRecords(prof, subKey)
    else if (state.page === 'settings') html = renderSettings()

    var mainEl = $('#main')
    if (mainEl) mainEl.innerHTML = html
  }

  function syncUnifiedScoreFromForm(formEl) {
    var prof = currentProfile()
    var draft = Object.assign({}, activeScoreInputs(prof))
    var fd = new FormData(formEl)
    fd.forEach(function (v, k) { draft[k] = v })
    state.scoreDraft = draft
    state.scoreSynced = false
    var area = $('#score-live-area')
    if (area) area.innerHTML = renderScoreLiveArea(draft)
    var badge = $('#score-live-badge')
    if (badge) {
      badge.className = 'tag warn'
      badge.textContent = '⚡ 实时试算中（未保存）'
    }
  }

  function bindEvents() {
    document.addEventListener('click', function (ev) {
      var subBtn = ev.target.closest('[data-subtab]')
      if (subBtn) {
        state.sub[state.page] = subBtn.getAttribute('data-subtab')
        render()
        return
      }
      var actBtn = ev.target.closest('[data-action]')
      if (actBtn) {
        if (actBtn.tagName === 'INPUT' && actBtn.type === 'checkbox') return
        if (actBtn.getAttribute('data-action') === 'select-pathway' && ev.target.closest('button')) return
        handleAction(actBtn.getAttribute('data-action'), actBtn)
      }
    })

    document.addEventListener('change', function (ev) {
      var t = ev.target
      if (t.getAttribute && t.getAttribute('data-action') === 'toggle-hosp-verify') {
        handleAction('toggle-hosp-verify', t)
        return
      }
      if (t.form && t.form.id === 'unified-score-form') {
        syncUnifiedScoreFromForm(t.form)
        return
      }
      if (t.id === 'profile-select') {
        state.profileId = t.value
        state.scoreDraft = null
        state.scoreSynced = true
        render()
        return
      }
      if (t.hasAttribute && t.hasAttribute('data-pick-metric')) {
        var mk = t.getAttribute('data-pick-metric')
        var idx = state.selMetrics.indexOf(mk)
        if (t.checked) {
          if (state.selMetrics.length >= 4) { t.checked = false; showToast('一图秀最多同时叠加 4 项指标（请先取消一项）'); return }
          if (idx < 0) state.selMetrics.push(mk)
        } else {
          if (state.selMetrics.length <= 1) { t.checked = true; showToast('至少保留 1 项指标用于展示'); return }
          if (idx >= 0) state.selMetrics.splice(idx, 1)
        }
        render()
      }
    })

    document.addEventListener('input', function (ev) {
      var t = ev.target
      if (t.form && t.form.id === 'unified-score-form') {
        syncUnifiedScoreFromForm(t.form)
        return
      }
      if (t.id === 'voice-score-input') {
        state.voiceDraftText = t.value
        return
      }
    })

    document.addEventListener('dragstart', function (ev) {
      var card = ev.target.closest && ev.target.closest('[data-drag-hosp]')
      if (!card) return
      state.dragHospId = card.getAttribute('data-drag-hosp')
      if (ev.dataTransfer) {
        ev.dataTransfer.effectAllowed = 'move'
        ev.dataTransfer.setData('text/plain', state.dragHospId)
      }
    })
    document.addEventListener('dragover', function (ev) {
      var card = ev.target.closest && ev.target.closest('[data-drag-hosp]')
      if (!card || !state.dragHospId) return
      ev.preventDefault()
    })
    document.addEventListener('drop', function (ev) {
      var card = ev.target.closest && ev.target.closest('[data-drag-hosp]')
      if (!card || !state.dragHospId) return
      ev.preventDefault()
      var targetId = card.getAttribute('data-drag-hosp')
      var srcId = state.dragHospId
      state.dragHospId = null
      if (!srcId || !targetId || srcId === targetId) return
      var prof = currentProfile()
      var allH = ensureEmergencyHospitals(prof)
      var srcH = null, dstH = null
      for (var i = 0; i < allH.length; i++) {
        if (allH[i].id === srcId) srcH = allH[i]
        if (allH[i].id === targetId) dstH = allH[i]
      }
      if (!srcH || !dstH || srcH.group !== dstH.group) {
        showToast('仅支持同一卒中救治路径分组内拖拽调整 TOP 1-3 顺序')
        return
      }
      var grpList = allH.filter(function (h) { return h.group === srcH.group })
        .sort(function (a, b) { return Number(a.rank || 99) - Number(b.rank || 99) })
      var fromIdx = grpList.indexOf(srcH)
      var toIdx = grpList.indexOf(dstH)
      if (toIdx === 0 && !srcH.capabilityVerified) {
        showToast('未勾选「🔒 防送错医院救治能力强制打勾门禁」前不可拖拽设为 TOP 1 首选送医！')
        return
      }
      grpList.splice(fromIdx, 1)
      grpList.splice(toIdx, 0, srcH)
      grpList.forEach(function (h, idx) { h.rank = idx + 1 })
      persistRecord('emergency_hospitals', { hospitals: allH })
    })

    if ($('#btn-theme')) $('#btn-theme').addEventListener('click', function () { handleAction('cycle-theme') })
    if ($('#btn-font')) $('#btn-font').addEventListener('click', function () { handleAction('toggle-font') })
    if ($('#dialog-close')) $('#dialog-close').addEventListener('click', function () { $('#dialog').close() })
    if ($('#dialog-cancel')) $('#dialog-cancel').addEventListener('click', function () { $('#dialog').close() })
    if ($('#agent-toggle')) $('#agent-toggle').addEventListener('click', function () {
      state.agentOpen = !state.agentOpen
      if ($('#agent-pane')) $('#agent-pane').classList.toggle('collapsed', !state.agentOpen)
      if ($('#agent-splitter')) $('#agent-splitter').classList.toggle('collapsed', !state.agentOpen)
    })
    if ($('#btn-agent-close')) $('#btn-agent-close').addEventListener('click', function () {
      state.agentOpen = false
      if ($('#agent-pane')) $('#agent-pane').classList.add('collapsed')
      if ($('#agent-splitter')) $('#agent-splitter').classList.add('collapsed')
    })
    if ($('#btn-agent-send')) $('#btn-agent-send').addEventListener('click', function () {
      var input = $('#agent-input'), body = $('#agent-body')
      if (!input || !body || !input.value.trim()) return
      var msg = document.createElement('div')
      msg.className = 'agent-msg user'
      msg.textContent = input.value.trim()
      body.appendChild(msg)
      input.value = ''
      showToast('演示态消息已记录（正式宿主由 DSH 原生会话处理）')
    })
  }

  function applyRouteHash() {
    var h = (location.hash || '').replace(/^#/, '')
    if (!h) return
    var parts = h.split('/')
    if (parts[0] && NAV.some(function (n) { return n.key === parts[0] })) {
      state.page = parts[0]
      if (parts[1] && SUBTABS[parts[0]]) state.sub[parts[0]] = parts[1]
    }
  }

  function boot() {
    var list = data().profiles || []
    state.profileId = list[0] ? list[0].id : null
    applyRouteHash()
    bindEvents()
    render()
  }

  window.CEREBRAL_APP = { state: state, render: render, ROUTES: ROUTES, APP_INFO: APP_INFO, openErCardModal: openErCardModal }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)
  else boot()
})()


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
