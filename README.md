# Markdown Preview — render, outline and lint Markdown right in the chat

No config. No API key. Offline. Zero dependencies.

- **Render**: headings with anchor ids, **bold**, *italic*, ~~strikethrough~~, inline code, fenced code blocks (escaped, language class preserved), tables, ordered/unordered lists, blockquotes, links, images, horizontal rules
- **Standalone HTML**: `full: true` returns a complete `<!doctype html>` document with clean styles — save it as `.html` and open in any browser
- **Outline**: heading tree with anchor ids and line numbers, ids guaranteed to match the rendered HTML
- **Lint**: unclosed code fences, table column mismatches, empty link URLs, `javascript:` links (neutralised in preview), very long lines
- HTML is always escaped; unsafe link schemes are replaced with `#`

DSH ≥ 0.2.0 · any model · works offline

## Install

```bash
dsh plugin --profile web add @liuhange/dsh-markdown-preview
```

Then ask "preview this markdown" or type:

```text
/preview render # 标题\n\nHello **world**
/preview outline # 标题\n## 小节
/preview lint | a | b |
```

## Tools

| Tool | What it does |
| --- | --- |
| `md_preview_render` | Markdown → HTML fragment, or full document with `full: true` |
| `md_preview_outline` | heading outline with ids and line numbers |
| `md_preview_lint` | list of lint issues with line numbers and severity |

## Commands

| Command | What it does |
| --- | --- |
| `/preview [render\|html\|outline\|lint] <markdown>` | everything above from the command line |

## Compatibility

- `dsh` >= 0.2.2-rc.5 < 0.3.0, Node >= 20, MIT
- Zero dependencies, no network

## Limits

A focused CommonMark subset: no nested lists, no reference-style links, no footnotes, no HTML passthrough (raw HTML is escaped). That keeps it safe and zero-dependency.

---

If Markdown Preview saved you a browser round trip, a ⭐ on [github.com/liuhange789/dsh-markdown-preview](https://github.com/liuhange789/dsh-markdown-preview) helps others find it.

[中文说明](./README.zh.md)