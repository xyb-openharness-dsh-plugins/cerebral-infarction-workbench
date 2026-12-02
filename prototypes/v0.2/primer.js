/* 脑梗死工作台 · 疾病概要（「?」入口）交互实现 */
(function (global) {
  'use strict'

  var PANEL_ID = 'disease-primer'
  var HASH = '#disease-primer'
  var state = { open: false, trigger: null, scrollY: 0, el: null }

  var esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    })
  }

  function data() { return global.DISEASE_PRIMER || null }
  function findTrigger() { return document.querySelector('[data-primer-open]') }

  var safeHref = function (u) {
    if (!u || typeof u !== 'string') return ''
    var t = u.trim()
    return /^https:\/\//i.test(t) ? t : ''
  }

  function sourceLine(s) {
    if (!s) return ''
    var bits = [s.org || s.name, s.doc].filter(Boolean).join(' · ')
    var tail = []
    var url = safeHref(s.url)
    if (s.entry) {
      tail.push(url ? '官方入口<a href="' + url + '" target="_blank" rel="noopener noreferrer" class="dp-link">打开 ↗</a>' : '官方入口')
    } else if (s.original) {
      tail.push(url ? '原件<a href="' + url + '" target="_blank" rel="noopener noreferrer" class="dp-link">打开/下载 ↗</a>' : '原件已取得')
    } else if (url) {
      tail.push('<a href="' + url + '" target="_blank" rel="noopener noreferrer" class="dp-link">查看来源 ↗</a>')
    }
    if (s.note) tail.push(esc(s.note))
    return esc(bits) + (tail.length ? '（' + tail.join(' · ') + '）' : '')
  }

  function sectionHtml(s, i) {
    var body = ''
    if (s.intro) body += '<p class="dp-lead">' + esc(s.intro) + '</p>'
    if (Array.isArray(s.paragraphs)) {
      body += s.paragraphs.map(function (p) { return '<p class="dp-lead">' + esc(p) + '</p>' }).join('')
    }
    var pts = s.points || s.facts || []
    if (pts.length) {
      body += '<ul class="dp-points">' + pts.map(function (p) { return '<li>' + esc(p) + '</li>' }).join('') + '</ul>'
    }
    if (!body) body = '<p class="dp-lead dp-empty">本台尚未整理这一段。</p>'
    var src = (s.sources && s.sources.length)
      ? '<p class="dp-src"><b>来源</b>' + s.sources.map(sourceLine).join(' ｜ ') + '</p>'
      : '<p class="dp-src dp-src-missing"><b>来源</b>未标注。</p>'
    return '<section class="dp-section" data-dp-section="' + esc(s.id) + '" aria-labelledby="dp-h-' + i + '">' +
      '<h3 id="dp-h-' + i + '">' + esc(s.title || '') + '</h3>' + body + src + '</section>'
  }

  function build() {
    if (state.el) return state.el
    var d = data() || {}
    var sections = Array.isArray(d.sections) ? d.sections : []
    var el = document.createElement('div')
    el.className = 'dp-overlay'
    el.id = PANEL_ID
    el.hidden = true
    el.innerHTML =
      '<div class="dp-panel" role="dialog" aria-modal="true" aria-labelledby="dp-title" tabindex="-1">' +
        '<div class="dp-head">' +
          '<button class="dp-btn dp-back" type="button" data-dp="back" aria-label="返回工作台">← <span>返回</span></button>' +
          '<div class="dp-head-title">' +
            '<span class="dp-crumb">脑梗死工作台 › 疾病概要</span>' +
            '<h2 class="dp-title" id="dp-title">' + esc(d.title || '脑梗死疾病概要') + ' <span class="dp-en">Acute Ischemic Stroke</span></h2>' +
          '</div>' +
          '<button class="dp-btn dp-close" type="button" data-dp="close" aria-label="关闭疾病概要">✕</button>' +
        '</div>' +
        '<div class="dp-body" tabindex="0">' +
          '<div class="dp-inner">' +
            '<p class="dp-note">本页为公开临床指南与科普资料的结构化整理，仅用于理解脑梗死急症识别、救治路径与指南出处；不构成个体临床判断，任何治疗方案请以接诊医生评估为准。</p>' +
            sections.map(sectionHtml).join('') +
            '<p class="dp-foot">最后更新 ' + esc(d.updated || '未标注') + ' · 疑似卒中请立即拨打 120 急诊，切勿因阅读资料延误救治。</p>' +
          '</div>' +
        '</div>' +
      '</div>'
    document.body.appendChild(el)
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-dp]') || e.target === el) close()
    })
    state.el = el
    return el
  }

  function open(trigger) {
    if (state.open || !data()) return
    var el = build()
    state.trigger = trigger || findTrigger()
    state.scrollY = global.scrollY || 0
    state.open = true
    el.hidden = false
    document.documentElement.classList.add('dp-lock')
    if (state.trigger) state.trigger.setAttribute('aria-expanded', 'true')
    try { global.history.pushState({ dp: 1 }, '', HASH) } catch (_) {}
    var panel = el.querySelector('.dp-panel')
    if (panel) panel.focus()
  }

  function applyClose() {
    if (!state.open) return
    state.open = false
    if (state.el) state.el.hidden = true
    document.documentElement.classList.remove('dp-lock')
    if (state.trigger) {
      state.trigger.setAttribute('aria-expanded', 'false')
      try { state.trigger.focus({ preventScroll: true }) } catch (_) {}
    }
    if (state.scrollY) { try { global.scrollTo(0, state.scrollY) } catch (_) {} }
    state.trigger = null
  }

  function close() {
    if (!state.open) return
    try {
      if (global.history && global.history.state && global.history.state.dp) {
        global.history.back()
        global.setTimeout(function () { if (state.open) applyClose() }, 200)
        return
      }
    } catch (_) {}
    applyClose()
  }

  function boot() {
    if (document.documentElement.getAttribute('data-dp-bound') === '1') return
    document.documentElement.setAttribute('data-dp-bound', '1')
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-primer-open]') : null
      if (!t) return
      e.preventDefault()
      open(t)
    })
    document.addEventListener('keydown', function (e) {
      if (state.open && e.key === 'Escape') { e.preventDefault(); close() }
    })
    global.addEventListener('popstate', function () { if (state.open) applyClose() })
  }

  global.DiseasePrimer = { open: open, close: close, isOpen: function () { return state.open }, data: data }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)
  else boot()
})(typeof window !== 'undefined' ? window : this)
