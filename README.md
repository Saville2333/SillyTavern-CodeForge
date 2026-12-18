# CodeForge 代码工坊

> SillyTavern 第三方扩展：把 AI 输出里的代码块变成漂亮的代码卡片，并直接在酒馆消息里打开 HTML / SVG / Mermaid 预览。

![代码卡片和设置面板](assets/screenshot-code.png)

![在消息内展开 HTML 预览](assets/screenshot-preview.png)

## 功能

- **代码块美化**：语言标签、行数 / 体积、语法高亮、行号、自动换行、长代码折叠、复制、下载。
- **190+ 种语言**：内置 highlight.js 11.11.1，不依赖外部 CDN，断网也能高亮。
- **HTML 预览**：AI 输出 `html` 代码块时，代码下方会出现可展开 / 收起的预览面板，iframe 直接在酒馆消息里运行。
- **SVG 预览**：`svg` 代码块自动生成预览。
- **Mermaid 图表**：`mermaid` 代码块自动渲染流程图、时序图等；Mermaid 11.17.2 已内置，离线可用，本地加载失败时自动回退 CDN。
- **多种打开方式**：消息内展开 / 收起、调整预览高度、酒馆内全屏弹窗、新窗口打开。
- **懒加载**：默认只显示预览入口，点击后才创建 iframe；关闭预览会销毁 iframe，停止其中的脚本。
- **安全沙箱**：`iframe` 默认不开放同源权限；需要 `localStorage` 等能力的演示页可以切到“自由模式”。
- **可自定义**：代码主题（自动 / 深邃黑 / 明亮白 / 赛博霓虹）、可预览语言列表、折叠阈值、自动识别语言、自定义 CSS。
- **不污染原消息**：关闭扩展会移除工具栏与预览，恢复原始代码文本。

## 安装

### 方式一：通过酒馆安装（推荐）

1. 打开 SillyTavern，进入 **Extensions（扩展）**。
2. 点击 **Install Extension（安装扩展）**。
3. 粘贴仓库地址：

   ```text
   https://github.com/Saville2333/SillyTavern-CodeForge
   ```

4. 安装后刷新酒馆页面。扩展会出现在 Extensions 面板里，名称为 **CodeForge 代码工坊**。

### 方式二：手动安装

把仓库克隆或解压到酒馆的第三方扩展目录：

```bash
cd SillyTavern/data/default-user/extensions/third-party
git clone https://github.com/Saville2333/SillyTavern-CodeForge
```

目录结构应为：

```text
third-party/
└── SillyTavern-CodeForge/
    ├── manifest.json
    ├── index.js
    ├── style.css
    └── vendor/
```

然后刷新酒馆页面。如果 `git clone` 较慢，也可以在 GitHub 页面下载 ZIP，解压后确认文件夹名是 `SillyTavern-CodeForge`（或任何名字，只要里面有 `manifest.json`）。

## 使用

安装后不需要额外操作。只要 AI 消息里有 Markdown 代码块，就会自动变成代码卡片。

### 让 AI 生成可预览代码

在提示词里加一句：

````text
需要可视化内容、交互页面或小游戏时，请输出一个完整、自包含的单文件 HTML，并用 ```html 代码块包裹。需要图表时使用 ```mermaid，需要矢量图时使用 ```svg。不要引用本地文件路径。
````

也可以让 AI 使用更明确的标签：

| 代码块语言 | 行为 |
| --- | --- |
| `html` / `htm` / `html-preview` / `html-artifact` / `artifact` / `web` | HTML 预览 |
| `svg` | SVG 预览 |
| `mermaid` / `mmd` | Mermaid 图表 |
| 其他语言 | 代码高亮、行号、折叠、复制、下载 |

想给别的语言加预览，可以在设置里把它加入“可预览的语言”。新加入的语言会被当作 HTML 预览，适合 `vue` 模板片段、Vue / Svelte 组件等能在浏览器里直接跑的代码。

### 工具栏

每个代码块顶部会显示：

- 语言、行数、字节数；
- **格式化**：仅在 JSON 代码块上出现；
- **预览**：仅 HTML / SVG / Mermaid 代码块出现；
- **换行**：切换当前代码块的自动换行；
- **折叠 / 展开**：长代码块可用；
- **复制**：复制原始代码（不是带行号的文本）；
- **下载**：按语言生成对应扩展名。

### 预览面板

- 点击代码块下方的 **HTML 实时预览** 展开 / 收起。
- 展开后工具栏有 **刷新**、**新窗口**、**全屏**、**收起**。
- 预览区域右下角可以拖动调整高度。
- 收起会销毁 iframe；再次展开会重新加载。这样可以停止 HTML 里正在运行的脚本。
- 全屏预览仍然覆盖在酒馆页面之上，不会跳出酒馆。

## 设置说明

设置面板在酒馆的 Extensions 侧栏中，展开 **CodeForge 代码工坊** 即可看到。

| 设置 | 说明 | 默认 |
| --- | --- | --- |
| 启用扩展 | 关闭后移除所有代码卡片，恢复原始代码块 | 开 |
| 语法高亮 | 使用内置 highlight.js | 开 |
| 自动识别语言 | 没有语言标记时尝试自动判断（可能误判） | 开 |
| 显示行号 | 超长代码（>6000 行）会自动跳出行号包裹以降低开销 | 开 |
| 默认自动换行 | 只影响新代码块，单个代码块仍可切换 | 关 |
| 自动折叠长代码 | 超过阈值默认收起 | 开 |
| 折叠阈值 | 长代码阈值 | 24 行 |
| 自动生成预览面板 | HTML / SVG / Mermaid 代码块下方自动出现预览条 | 开 |
| 预览默认展开 | 立即加载并展开所有自动预览，代码多时可能变慢 | 关 |
| 可预览的语言 | 逗号分隔；默认包含 html、htm、html-preview、html-artifact、artifact、web、svg、mermaid、mmd | 见左 |
| 预览沙箱 | 安全沙箱 / 自由模式 | 安全沙箱 |
| 代码主题 | 自动 / 深邃黑 / 明亮白 / 赛博霓虹 | 自动 |
| 自定义 CSS（高级） | 注入到整个酒馆页面的额外样式 | 空 |
| 重新扫描当前聊天 | 重新处理当前聊天里的代码块 | - |
| 恢复默认 | 所有设置回到默认值 | - |

### 自定义 CSS 示例

```css
/* 把强调色换成粉色 */
.cf-code {
    --cf-accent: #ff7a90;
    --cf-accent-fg: #2a0610;
}

/* 让预览区域更高 */
.cf-artifact-frame-wrap {
    height: 32rem;
}

/* 圆角更小 */
.cf-code {
    border-radius: 6px;
}
```

## 安全说明

预览里的代码来自 AI / 用户输入，默认按不可信代码处理。

- **安全沙箱**（默认）：允许脚本、表单、弹窗、下载、指针锁定等，但**不允许** `allow-same-origin`、顶层导航权限。这样 iframe 不能读取酒馆的 `localStorage`、cookie 或父页面 DOM，也不能用脚本把整个酒馆页面跳走。
- **自由模式**：额外加上 `allow-same-origin`、`allow-top-navigation-by-user-activation` 等权限。适合需要 `localStorage`、IndexedDB 的演示页，但意味着预览代码可以访问酒馆页面的同源数据。**只对可信代码使用。**
- **新窗口**：会以普通页面方式打开完整 HTML（没有 iframe 沙箱），同样只建议用于可信代码。
- 扩展本身不会把聊天内容发送到任何服务器。HTML 代码里自己写的 `fetch`、CDN 引用、Mermaid 的 CDN 回退除外，这些是代码本身的行为。
- “新窗口”打开的是当前代码块里的 HTML，不是酒馆页面。普通 HTML 片段会被自动补上基础页面结构。

## 兼容性

- 目标版本：SillyTavern `release` 分支当前的消息 DOM 结构（`<pre><code class="language-...">`）。
- 浏览器需要支持 `iframe srcdoc`、`sandbox`、ES Modules 和 CSS 变量。现代 Chrome / Edge / Firefox 可用。
- 扩展会替换酒馆自带的代码复制按钮，并接管 code 元素的高亮；自带的 `hljs.highlightElement` 不会破坏行号标记。
- 与其它代码块扩展（如代码渲染器、JS-Slash-Runner 的代码块功能）可能重叠；遇到冲突可以在 Extensions 面板里调整加载顺序，或者只保留一个。
- 只处理聊天区域 `#chat` 里的代码块，不处理设置界面、提示词管理器里的代码。
- 设置界面目前为中文。

## 常见问题

### 预览按钮没有出现？

检查代码块的语言是否在设置里的“可预览的语言”列表中；`html`、`svg`、`mermaid`、`mmd` 默认已开启。可以点“重新扫描当前聊天”。

如果工具栏的“预览”按钮在，但代码下方没有自动出现预览条，检查“自动生成预览面板”是否开启；关闭它之后仍可点工具栏的“预览”手动创建面板。

### HTML 里 `localStorage` 报错？

这是安全沙箱禁止同源存储导致的。把“预览沙箱”切到“自由模式”，或修改代码不要依赖存储。

### 预览高度太小 / 想全屏？

预览区域右下角可以拖动调整高度。也可以点预览工具栏的“全屏”，在酒馆内打开大窗口。

### Mermaid 显示很慢？

第一次打开需要加载内置的 3.6 MB Mermaid 脚本，之后浏览器会缓存。若本地文件加载失败，会尝试从 CDN 获取。图表语法有误时会显示错误信息。

### 为什么复制按钮和酒馆自带的不一样？

本扩展隐藏了酒馆自带的代码复制图标，改用工具栏里的“复制”。这样可以复制精确的原始代码（包括换行，不受行号包裹影响），并同时提供下载、折叠等操作。

### 代码块的位置和样式有点怪？

不同酒馆主题会覆盖 `pre`、`code` 的基础样式。本扩展的样式尽量使用自身类名隔离；如果仍有冲突，可以通过“自定义 CSS”覆盖，或在 GitHub 提 issue 并附上主题名。

## 开发

```text
SillyTavern-CodeForge/
├── manifest.json
├── index.js              # 扩展逻辑
├── style.css             # 代码卡片、预览、弹窗、设置面板样式
├── vendor/
│   ├── highlight.min.js  # highlight.js 11.11.1（全部语言）
│   ├── mermaid.min.js    # mermaid 11.17.2
│   ├── LICENSE-highlightjs.txt
│   └── LICENSE-mermaid.txt
├── assets/               # README 截图
├── README.md
├── CHANGELOG.md
└── LICENSE
```

开发时使用了模拟酒馆消息 DOM 的本地测试页进行自动化冒烟测试，覆盖代码卡片生成、HTML iframe 脚本执行、全屏弹窗、JSON 格式化、设置切换、沙箱权限、SVG 和 Mermaid 渲染等 12 项；Mermaid 测试在屏蔽 CDN 的情况下验证了本地文件路径。

## 许可证

- 本扩展代码：MIT，见 [LICENSE](LICENSE)。
- highlight.js：BSD-3-Clause，见 [vendor/LICENSE-highlightjs.txt](vendor/LICENSE-highlightjs.txt)。
- Mermaid：MIT，见 [vendor/LICENSE-mermaid.txt](vendor/LICENSE-mermaid.txt)。

## 致谢

- [SillyTavern](https://github.com/SillyTavern/SillyTavern)
- [highlight.js](https://github.com/highlightjs/highlight.js)
- [Mermaid](https://github.com/mermaid-js/mermaid)
