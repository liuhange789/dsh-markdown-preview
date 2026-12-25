// Generated from src/client.js by scripts/build.mjs; do not edit.
;(function () {
  const registry = window.__ModuleLoader__
  if (registry === undefined || typeof registry.load !== 'function') {
    console.error('@liuhange/dsh-markdown-preview: window.__ModuleLoader__ is unavailable')
    return
  }
  registry.load({
    id: '@liuhange/dsh-markdown-preview',
    factory: function (require) {
      var module = { exports: {} }
      var exports = module.exports
/**
 * Browser half: a Markdown preview that follows the composer. What you type is
 * rendered underneath it (headings, bold, lists, quotes, code) so a long prompt
 * reads the way it will arrive — no sending just to check the formatting.
 */
const React = require('react')

const h = React.createElement

const MAX_CHARS = 4000

const wrapStyle = {
  margin: '2px 0 0',
  borderTop: '1px dashed var(--dsw-alias-border, rgba(127,127,127,0.3))',
  fontSize: '12px',
  lineHeight: '1.55',
}

const headStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  padding: '2px 0',
  fontSize: '11px',
  opacity: 0.7,
  cursor: 'pointer',
  userSelect: 'none',
}

const bodyStyle = {
  maxHeight: '180px',
  overflowY: 'auto',
  padding: '4px 2px 6px',
  wordBreak: 'break-word',
}

function findComposer() {
  const selectors = ['textarea[data-slot="conversation.input"]', '[data-slot="conversation.input"] textarea', 'textarea']
  for (const selector of selectors) {
    const node = document.querySelector(selector)
    if (node) return node
  }
  return null
}

/** Very small Markdown → React renderer: enough for prompts, no dependencies. */
function renderInline(text, keyPrefix) {
  const nodes = []
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g
  let last = 0
  let match
  let index = 0
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index))
    const token = match[0]
    const key = `${keyPrefix}-${index}`
    index += 1
    if (token.startsWith('**')) nodes.push(h('strong', { key }, token.slice(2, -2)))
    else if (token.startsWith('`')) nodes.push(h('code', {
      key,
      style: { padding: '0 3px', borderRadius: '3px', background: 'rgba(127,127,127,0.16)', fontSize: '11px' },
    }, token.slice(1, -1)))
    else nodes.push(h('em', { key }, token.slice(1, -1)))
    last = match.index + token.length
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

function renderMarkdown(markdown) {
  const lines = String(markdown ?? '').slice(0, MAX_CHARS).split('\n')
  const blocks = []
  let code = null
  let list = null

  const flushList = () => {
    if (list) {
      const items = list.items.map((item, index) => h('li', { key: index }, renderInline(item, `li-${blocks.length}-${index}`)))
      blocks.push(list.ordered ? h('ol', { key: `l${blocks.length}`, style: { margin: '2px 0', paddingLeft: '18px' } }, items)
        : h('ul', { key: `l${blocks.length}`, style: { margin: '2px 0', paddingLeft: '18px' } }, items))
      list = null
    }
  }

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      if (code === null) {
        flushList()
        code = []
      } else {
        blocks.push(h('pre', {
          key: `c${blocks.length}`,
          style: {
            margin: '4px 0',
            padding: '6px 8px',
            borderRadius: '6px',
            background: 'rgba(127,127,127,0.12)',
            fontFamily: 'ui-monospace, Consolas, monospace',
            fontSize: '11px',
            whiteSpace: 'pre-wrap',
            overflowX: 'auto',
          },
        }, code.join('\n')))
        code = null
      }
      continue
    }
    if (code !== null) {
      code.push(line)
      continue
    }
    if (!line.trim()) {
      flushList()
      continue
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(line)
    if (heading) {
      flushList()
      const level = heading[1].length
      blocks.push(h(`h${Math.min(4, level + 2)}`, {
        key: `h${blocks.length}`,
        style: { margin: '3px 0', fontSize: `${15 - level}px` },
      }, renderInline(heading[2], `h${blocks.length}`)))
      continue
    }
    const quote = /^>\s?(.*)$/.exec(line)
    if (quote) {
      flushList()
      blocks.push(h('blockquote', {
        key: `q${blocks.length}`,
        style: { margin: '3px 0', paddingLeft: '8px', borderLeft: '3px solid rgba(127,127,127,0.4)', opacity: 0.85 },
      }, renderInline(quote[1], `q${blocks.length}`)))
      continue
    }
    const bullet = /^\s*[-*+]\s+(.*)$/.exec(line)
    if (bullet) {
      if (!list || list.ordered) {
        flushList()
        list = { ordered: false, items: [] }
      }
      list.items.push(bullet[1])
      continue
    }
    const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line)
    if (numbered) {
      if (!list || !list.ordered) {
        flushList()
        list = { ordered: true, items: [] }
      }
      list.items.push(numbered[1])
      continue
    }
    flushList()
    blocks.push(h('p', { key: `p${blocks.length}`, style: { margin: '2px 0' } }, renderInline(line, `p${blocks.length}`)))
  }
  flushList()
  if (code !== null) blocks.push(h('pre', { key: `c${blocks.length}`, style: { margin: '4px 0', opacity: 0.7 } }, code.join('\n')))
  return blocks
}

function MarkdownPreview() {
  const [text, setText] = React.useState('')
  const [open, setOpen] = React.useState(true)

  React.useEffect(() => {
    const composer = findComposer()
    if (!composer) return undefined
    const sync = () => setText(composer.value ?? composer.textContent ?? '')
    sync()
    composer.addEventListener('input', sync)
    const timer = setInterval(sync, 800)
    return () => {
      composer.removeEventListener('input', sync)
      clearInterval(timer)
    }
  }, [])

  if (!text.trim()) return null
  const lines = text.split('\n').length
  return h('div', { style: wrapStyle },
    h('div', { style: headStyle, onClick: () => setOpen((value) => !value) },
      h('span', null, open ? '▾' : '▸'),
      h('span', null, 'Markdown 预览'),
      h('span', { style: { opacity: 0.7 } }, `${text.length} 字 · ${lines} 行`)),
    open ? h('div', { style: bodyStyle }, renderMarkdown(text)) : null)
}

module.exports = {
  name: 'markdown-preview',
  inject: ['slots'],
  internals: { renderMarkdown, renderInline },
  apply(ctx) {
    ctx.slots.inject('conversation.input.activity', () => ctx.slots.register({
      name: 'conversation.input.activity',
      id: 'markdown-preview',
      order: 10,
      inject: () => ({}),
    }, MarkdownPreview))
  },
}

      return module.exports
    },
  })
})()
