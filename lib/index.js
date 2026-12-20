import { createLogger, registerCommand, registerTool } from './kit/host.js'
import { lintMarkdown, outline, renderDocument, renderLint, renderMarkdown, renderOutline } from './core/mdrender.js'

export const name = 'dsh-markdown-preview'
export const inject = ['commands', 'tools']

function countHtmlStats(html) {
  const tables = (html.match(/<table>/g) ?? []).length
  const codeBlocks = (html.match(/<pre>/g) ?? []).length
  const links = (html.match(/<a /g) ?? []).length
  const headings = (html.match(/<h[1-6] /g) ?? []).length
  return { tables, codeBlocks, links, headings }
}

export function apply(ctx) {
  const log = createLogger(ctx, name)
  const disposers = []

  disposers.push(
    registerTool(ctx, {
      name: 'md_preview_render',
      description:
        'Render Markdown to HTML right in the chat: headings (with anchor ids), bold/italic/strikethrough, inline code and fenced code blocks, tables, ordered/unordered lists, blockquotes, links and images, horizontal rules. Unsafe link schemes are neutralised. Use full=true to get a standalone HTML document with styles ready to save as .html.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['markdown'],
        properties: {
          markdown: { type: 'string', description: 'Markdown source' },
          full: { type: 'boolean', description: 'Return a complete HTML document (doctype + styles) instead of a fragment' },
          title: { type: 'string', description: 'Document title when full=true' },
        },
      },
      async execute(args) {
        const src = String(args.markdown ?? '')
        const stats = countHtmlStats(renderMarkdown(src))
        log.info(`md_preview_render ${src.length} chars → ${stats.headings} headings, ${stats.tables} tables`)
        if (args.full) return renderDocument(src, args.title || 'Markdown Preview')
        const html = renderMarkdown(src)
        return `<!-- ${stats.headings} headings · ${stats.tables} tables · ${stats.codeBlocks} code blocks · ${stats.links} links -->\n${html}`
      },
    }),
  )

  disposers.push(
    registerTool(ctx, {
      name: 'md_preview_outline',
      description: 'Extract the heading outline (table of contents) of a Markdown document with anchor ids and line numbers.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['markdown'],
        properties: { markdown: { type: 'string', description: 'Markdown source' } },
      },
      async execute(args) {
        return renderOutline(args.markdown)
      },
    }),
  )

  disposers.push(
    registerTool(ctx, {
      name: 'md_preview_lint',
      description: 'Lint Markdown: unclosed code fences, table column mismatches, empty links, unsafe javascript: links, very long lines.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['markdown'],
        properties: { markdown: { type: 'string', description: 'Markdown source' } },
      },
      async execute(args) {
        return renderLint(args.markdown)
      },
    }),
  )

  disposers.push(
    registerCommand(ctx, {
      name: 'preview',
      description: 'Markdown Preview: /preview render <markdown> | outline <markdown> | lint <markdown> | html <markdown>',
      input: '[render|html|outline|lint] <markdown>',
      handler: async (raw) => {
        const input = String(typeof raw === 'string' ? raw : raw?.rawInput ?? '').trim()
        if (!input) throw new Error('Usage: /preview render # Title\\n\\nHello **world**')
        const m = input.match(/^(render|html|outline|lint)\s+([\s\S]+)$/)
        const mode = m ? m[1] : 'render'
        const body = m ? m[2] : input
        if (mode === 'html') return renderDocument(body)
        if (mode === 'outline') return renderOutline(body)
        if (mode === 'lint') return renderLint(body)
        return renderMarkdown(body)
      },
    }),
  )

  return () => {
    for (const dispose of disposers) {
      try {
        dispose?.()
      } catch {
        // best effort
      }
    }
  }
}