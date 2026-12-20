# Markdown 实时预览 — 在对话里渲染、提取大纲、检查 Markdown

零配置 · 零密钥 · 离线可用 · 零依赖

- **渲染**：标题（带锚点 id）、**粗体**、*斜体*、~~删除线~~、行内代码、围栏代码块（转义并保留语言 class）、表格、有序/无序列表、引用、链接、图片、分隔线
- **独立 HTML**：`full: true` 输出带简洁样式的完整 `<!doctype html>` 文档，可存为 `.html` 直接用浏览器打开
- **大纲**：标题树与锚点 id、行号，id 与渲染结果严格一致
- **检查**：未闭合代码块、表格列数不齐、空链接、`javascript:` 链接（预览中会被中和）、过长行
- 所有文本均做 HTML 转义；不安全的链接协议会被替换为 `#`

DSH ≥ 0.2.0 · 任意模型 · 离线可用 · MIT

## 安装

```bash
dsh plugin --profile web add @liuhange/dsh-markdown-preview
```

然后说“预览这段 Markdown”，或输入：

```text
/preview render # 标题\n\nHello **world**
/preview outline # 标题\n## 小节
/preview lint | a | b |
```

## 工具与命令

| 工具 | 作用 |
| --- | --- |
| `md_preview_render` | Markdown → HTML 片段；`full: true` 时输出完整文档 |
| `md_preview_outline` | 标题大纲（含 id 与行号） |
| `md_preview_lint` | 格式问题列表（行号 + 级别） |
| `/preview [render\|html\|outline\|lint] <markdown>` | 命令行入口 |

## 说明

- `dsh` >= 0.2.2-rc.5 < 0.3.0，Node >= 20，MIT；零依赖、不联网
- 覆盖常用 CommonMark 子集：不支持嵌套列表、引用式链接、脚注与原生 HTML 直通（HTML 会被转义），以保证安全与零依赖

---

如果它帮你省了一次开浏览器预览的来回，欢迎在 [github.com/liuhange789/dsh-markdown-preview](https://github.com/liuhange789/dsh-markdown-preview) 点一个 ⭐。

[English](./README.md)