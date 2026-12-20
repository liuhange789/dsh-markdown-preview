/** Pure Markdown → HTML renderer, outline extractor and lightweight linter. */

export function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function safeHref(url) {
  const u = String(url ?? '').trim()
  if (/^(https?:|mailto:|#|\/)/i.test(u)) return u
  return '#'
}

function slugify(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'section'
}

function inline(text) {
  let out = escapeHtml(text)
  // code spans first so their content is not further formatted
  const codes = []
  out = out.replace(/`([^`]+)`/g, (_m, c) => {
    codes.push(c)
    return `\u0000C${codes.length - 1}\u0000`
  })
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (_m, alt, src) => `<img src="${escapeHtml(safeHref(src))}" alt="${alt}" />`)
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (_m, label, href) => `<a href="${escapeHtml(safeHref(href))}">${label}</a>`)
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/__([^_]+)__/g, '<strong>$1</strong>')
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
  out = out.replace(/(^|[^_])_([^_\n]+)_/g, '$1<em>$2</em>')
  out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>')
  out = out.replace(/\u0000C(\d+)\u0000/g, (_m, i) => `<code>${codes[Number(i)]}</code>`)
  return out
}

function splitRow(line) {
  let s = line.trim()
  if (s.startsWith('|')) s = s.slice(1)
  if (s.endsWith('|')) s = s.slice(0, -1)
  return s.split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, '|').trim())
}

function isSeparatorRow(line) {
  return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line)
}

/** Render Markdown to an HTML fragment. */
export function renderMarkdown(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n')
  const html = []
  const usedSlugs = new Map()
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const fence = line.match(/^\s*(```|~~~)\s*([\w+-]*)\s*$/)
    if (fence) {
      const marker = fence[1]
      const lang = fence[2] || ''
      const buf = []
      i += 1
      while (i < lines.length && !lines[i].trim().startsWith(marker)) {
        buf.push(lines[i])
        i += 1
      }
      i += 1
      html.push(`<pre><code${lang ? ` class="language-${escapeHtml(lang)}"` : ''}>${escapeHtml(buf.join('\n'))}</code></pre>`)
      continue
    }
    if (/^\s*$/.test(line)) {
      i += 1
      continue
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/)
    if (heading) {
      const level = heading[1].length
      const text = heading[2].trim()
      const base = slugify(text)
      let slug = base
      if (usedSlugs.has(base)) {
        const n = usedSlugs.get(base)
        usedSlugs.set(base, n + 1)
        slug = `${base}-${n}`
      } else usedSlugs.set(base, 1)
      html.push(`<h${level} id="${slug}">${inline(text)}</h${level}>`)
      i += 1
      continue
    }
    if (/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(line)) {
      html.push('<hr />')
      i += 1
      continue
    }
    // table
    if (line.includes('|') && i + 1 < lines.length && isSeparatorRow(lines[i + 1])) {
      const head = splitRow(line)
      i += 2
      const rows = []
      while (i < lines.length && lines[i].includes('|') && !/^\s*$/.test(lines[i])) {
        rows.push(splitRow(lines[i]))
        i += 1
      }
      html.push('<table>')
      html.push(`<thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead>`)
      html.push('<tbody>')
      for (const r of rows) html.push(`<tr>${head.map((_h, idx) => `<td>${inline(r[idx] ?? '')}</td>`).join('')}</tr>`)
      html.push('</tbody></table>')
      continue
    }
    // blockquote
    if (/^\s*>\s?/.test(line)) {
      const buf = []
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*>\s?/, ''))
        i += 1
      }
      html.push(`<blockquote>${renderMarkdown(buf.join('\n'))}</blockquote>`)
      continue
    }
    // lists
    const ulMatch = /^\s*[-*+]\s+(.*)$/.exec(line)
    const olMatch = /^\s*(\d+)[.)]\s+(.*)$/.exec(line)
    if (ulMatch || olMatch) {
      const ordered = Boolean(olMatch)
      const items = []
      while (i < lines.length) {
        const m = ordered ? /^\s*\d+[.)]\s+(.*)$/.exec(lines[i]) : /^\s*[-*+]\s+(.*)$/.exec(lines[i])
        if (!m) break
        items.push(m[1])
        i += 1
      }
      const tag = ordered ? 'ol' : 'ul'
      html.push(`<${tag}>${items.map((it) => `<li>${inline(it)}</li>`).join('')}</${tag}>`)
      continue
    }
    // paragraph
    const para = []
    while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^(#{1,6}\s|```|~~~|\s*>|\s*[-*+]\s|\s*\d+[.)]\s)/.test(lines[i])) {
      if (lines[i].includes('|') && i + 1 < lines.length && isSeparatorRow(lines[i + 1])) break
      para.push(lines[i])
      i += 1
    }
    if (para.length) html.push(`<p>${para.map(inline).join('<br />')}</p>`)
    else {
      html.push(`<p>${inline(lines[i])}</p>`)
      i += 1
    }
  }
  return html.join('\n')
}

/** Wrap a fragment into a standalone preview document. */
export function renderDocument(markdown, title = 'Markdown Preview') {
  return [
    '<!doctype html>',
    '<html lang="zh-CN"><head><meta charset="utf-8" />',
    `<title>${escapeHtml(title)}</title>`,
    '<style>body{font:16px/1.65 system-ui,-apple-system,"Segoe UI",sans-serif;max-width:820px;margin:32px auto;padding:0 20px;color:#1f2328}pre{background:#f6f8fa;padding:12px 14px;border-radius:8px;overflow:auto}code{background:#f6f8fa;padding:1px 5px;border-radius:4px}pre code{background:none;padding:0}table{border-collapse:collapse}th,td{border:1px solid #d0d7de;padding:6px 12px}blockquote{margin:0;padding:2px 14px;border-left:4px solid #d0d7de;color:#57606a}</style>',
    '</head><body>',
    renderMarkdown(markdown),
    '</body></html>',
  ].join('\n')
}

/** Heading outline with levels, anchors (matching ids emitted by renderMarkdown) and line numbers. */
export function outline(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n')
  const out = []
  const used = new Map()
  let inFence = false
  lines.forEach((line, idx) => {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence
    if (inFence) return
    const m = /^(#{1,6})\s+(.*)$/.exec(line)
    if (!m) return
    const base = slugify(m[2].trim())
    let slug = base
    if (used.has(base)) {
      const n = used.get(base)
      used.set(base, n + 1)
      slug = `${base}-${n}`
    } else used.set(base, 1)
    out.push({ level: m[1].length, text: m[2].trim(), id: slug, line: idx + 1 })
  })
  return out
}

export function renderOutline(markdown) {
  const items = outline(markdown)
  if (!items.length) return 'No headings found (use #, ##, ### …).'
  return items.map((h) => `${'  '.repeat(h.level - 1)}- ${h.text}  (#${h.id}, line ${h.line})`).join('\n')
}

/** Lightweight lint: unclosed fences, table column mismatches, empty links, very long lines. */
export function lintMarkdown(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n')
  const issues = []
  let fenceOpen = null
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    const f = /^\s*(```|~~~)/.exec(line)
    if (f) {
      if (fenceOpen === null) fenceOpen = { marker: f[1], line: i + 1 }
      else if (f[1] === fenceOpen.marker) fenceOpen = null
      continue
    }
    if (fenceOpen) continue
    if (line.includes('|') && i + 1 < lines.length && isSeparatorRow(lines[i + 1])) {
      const cols = splitRow(line).length
      let j = i + 2
      while (j < lines.length && lines[j].includes('|') && !/^\s*$/.test(lines[j])) {
        const c = splitRow(lines[j]).length
        if (c !== cols) issues.push({ line: j + 1, level: 'warn', message: `table row has ${c} cells, header has ${cols}` })
        j += 1
      }
      const sepCols = splitRow(lines[i + 1]).length
      if (sepCols !== cols) issues.push({ line: i + 2, level: 'warn', message: `separator row has ${sepCols} cells, header has ${cols}` })
    }
    if (/\]\(\s*\)/.test(line)) issues.push({ line: i + 1, level: 'warn', message: 'link has an empty URL' })
    if (/\]\((?!#|https?:|mailto:|\/\/)[^)]*:\/\//i.test(line) && /\]\(javascript:/i.test(line)) issues.push({ line: i + 1, level: 'error', message: 'javascript: link will be neutralised in preview' })
    if (line.length > 400) issues.push({ line: i + 1, level: 'info', message: `very long line (${line.length} chars) — consider wrapping` })
  }
  if (fenceOpen) issues.push({ line: fenceOpen.line, level: 'error', message: `code fence ${fenceOpen.marker} opened here is never closed` })
  return issues
}

export function renderLint(markdown) {
  const issues = lintMarkdown(markdown)
  if (!issues.length) return '✅ No issues found.'
  const icon = { error: '❌', warn: '⚠️', info: 'ℹ️' }
  return [`${issues.length} issue(s):`, '', ...issues.map((it) => `- ${icon[it.level] ?? '•'} line ${it.line}: ${it.message}`)].join('\n')
}