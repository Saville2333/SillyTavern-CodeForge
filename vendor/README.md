# 第三方库

这个目录里的文件是浏览器端直接加载的第三方库：

| 文件 | 版本 | 上游 | 许可证 |
| --- | --- | --- | --- |
| `highlight.min.js` | 11.11.1 | [highlight.js](https://github.com/highlightjs/highlight.js) | BSD-3-Clause，见 `LICENSE-highlightjs.txt` |
| `mermaid.min.js` | 11.17.2 | [mermaid](https://github.com/mermaid-js/mermaid) | MIT，见 `LICENSE-mermaid.txt` |

`highlight.min.js` 是通过 esbuild 把 `highlight.js` 的完整语言集（全部 190+ 语言）打包成的单文件 IIFE，暴露为 `globalThis.__codeforgeHljs`，避免覆盖酒馆或其他扩展使用的全局 `hljs`。

`mermaid.min.js` 是 npm 包 `mermaid@11.17.2` 的官方 `dist/mermaid.min.js` 原样文件，在 iframe 中使用，用于离线渲染图表。
