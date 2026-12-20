import test from 'node:test'
import assert from 'node:assert/strict'
import { apply, inject, name } from '../src/index.js'
import { escapeHtml, lintMarkdown, outline, renderDocument, renderLint, renderMarkdown, renderOutline } from '../src/core/mdrender.js'

function mockCtx() {
  const tools = new Map()
  const commands = new Map()
  return {
    tools,
    commands,
    ctx: {
      log() {},
      tools: { register: (d) => { tools.set(d.name, d); return () => tools.delete(d.name) } },
      commands: { register: (d) => { commands.set(d.name, d); return () => commands.delete(d.name) } },
    },
  }
}

test('plugin contract: 3 tools + 1 command', () => {
  const { ctx, tools, commands } = mockCtx()
  const dispose = apply(ctx)
  assert.equal(name, 'dsh-markdown-preview')
  assert.deepEqual([...inject].sort(), ['commands', 'tools'])
  assert.deepEqual([...tools.keys()].sort(), ['md_preview_lint', 'md_preview_outline', 'md_preview_render'])
  assert.deepEqual([...commands.keys()], ['preview'])
  dispose()
  assert.equal(tools.size, 0)
})

test('escapeHtml + renderMarkdown covers headings, emphasis, code, tables, lists, quotes, links', () => {
  assert.equal(escapeHtml('<a href="x">&'), '&lt;a href=&quot;x&quot;&gt;&amp;')
  const md = [
    '# 标题 One',
    '',
    'Hello **bold** and *italic* and ~~gone~~ and `code <x>`.',
    '',
    '```js',
    'const a = 1 < 2',
    '```',
    '',
    '| 名称 | 值 |',
    '| --- | --- |',
    '| a | **1** |',
    '',
    '- item 1',
    '- item 2',
    '',
    '1. first',
    '2. second',
    '',
    '> quoted **text**',
    '',
    '---',
    '',
    '[ok](https://example.com/a) [bad](javascript:alert(1)) ![img](https://example.com/a.png)',
  ].join('\n')
  const html = renderMarkdown(md)
  assert.match(html, /<h1 id="[^"]+">标题 One<\/h1>/)
  assert.match(html, /<strong>bold<\/strong>/)
  assert.match(html, /<em>italic<\/em>/)
  assert.match(html, /<del>gone<\/del>/)
  assert.match(html, /<code>code &lt;x&gt;<\/code>/)
  assert.match(html, /<pre><code class="language-js">const a = 1 &lt; 2<\/code><\/pre>/)
  assert.match(html, /<table>/)
  assert.match(html, /<th>名称<\/th>/)
  assert.match(html, /<td><strong>1<\/strong><\/td>/)
  assert.match(html, /<ul><li>item 1<\/li><li>item 2<\/li><\/ul>/)
  assert.match(html, /<ol><li>first<\/li><li>second<\/li><\/ol>/)
  assert.match(html, /<blockquote><p>quoted <strong>text<\/strong><\/p><\/blockquote>/)
  assert.match(html, /<hr \/>/)
  assert.match(html, /<a href="https:\/\/example.com\/a">ok<\/a>/)
  assert.ok(!html.includes('javascript:alert'))
  assert.match(html, /<img src="https:\/\/example.com\/a.png" alt="img" \/>/)
})

test('outline ids match rendered heading ids; duplicate slugs get suffixes', () => {
  const md = '# A\n\ntext\n\n## 中文 标题\n\n## A\n\n```\n# not a heading\n```\n'
  const out = outline(md)
  assert.deepEqual(out.map((h) => [h.level, h.text]), [[1, 'A'], [2, '中文 标题'], [2, 'A']])
  assert.equal(out[2].id, 'a-1')
  const html = renderMarkdown(md)
  for (const h of out) assert.ok(html.includes(`id="${h.id}"`), `missing id ${h.id}`)
  assert.equal(outline('# A\n# A').at(-1).id, 'a-1')
  assert.match(renderOutline('# One\n## Two'), /#one/)
  assert.match(renderOutline('no headings'), /No headings/)
})

test('lintMarkdown flags unclosed fence, table mismatch, empty link, long line', () => {
  const issues = lintMarkdown(['```', 'code'].join('\n'))
  assert.ok(issues.some((i) => i.level === 'error' && /never closed/.test(i.message)))
  const t = lintMarkdown('| a | b |\n| --- | --- |\n| only-one |\n')
  assert.ok(t.some((i) => /table row has 1 cells, header has 2/.test(i.message)))
  const e = lintMarkdown('[x]()')
  assert.ok(e.some((i) => /empty URL/.test(i.message)))
  const l = lintMarkdown('x'.repeat(450))
  assert.ok(l.some((i) => i.level === 'info'))
  assert.match(renderLint('clean text'), /No issues/)
  assert.match(renderLint('```'), /issue/)
  const doc = renderDocument('# Hi', 'T')
  assert.match(doc, /<!doctype html>/)
  assert.match(doc, /<title>T<\/title>/)
})

test('tools + command end to end', async () => {
  const { ctx, tools, commands } = mockCtx()
  apply(ctx)
  const frag = await tools.get('md_preview_render').execute({ markdown: '# Hi\n\n**b**' })
  assert.match(frag, /<h1 id="hi">Hi<\/h1>/)
  const full = await tools.get('md_preview_render').execute({ markdown: '# Hi', full: true, title: 'Demo' })
  assert.match(full, /<!doctype html>/)
  const out = await tools.get('md_preview_outline').execute({ markdown: '# Hi\n## There' })
  assert.match(out, /There/)
  const lint = await tools.get('md_preview_lint').execute({ markdown: 'plain' })
  assert.match(lint, /No issues/)
  const cmd = await commands.get('preview').handler({ rawInput: 'render # Hello' })
  assert.equal(cmd.kind, 'success')
  assert.match(cmd.text, /<h1/)
  const cmd2 = await commands.get('preview').handler({ rawInput: 'outline # Hello' })
  assert.match(cmd2.text, /Hello/)
})