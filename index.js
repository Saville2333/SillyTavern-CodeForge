import { extension_settings, getContext } from '../../../extensions.js';
import { saveSettingsDebounced } from '../../../../script.js';

const MODULE_NAME = 'codeforge';
const VERSION = '1.0.0';
const MAX_LINE_WRAP = 6000;
const MAX_AUTO_DETECT_CHARS = 120000;
const MAX_AUTO_DETECT_LINES = 2500;

const DEFAULT_SETTINGS = Object.freeze({
    enabled: true,
    highlight: true,
    autoDetect: true,
    lineNumbers: true,
    wrap: false,
    collapseLong: true,
    collapseLines: 24,
    autoPreview: true,
    previewOpen: false,
    theme: 'auto',
    sandbox: 'standard',
    renderLanguages: 'html, htm, html-preview, html-artifact, artifact, web, svg, mermaid, mmd',
    customCss: '',
});

const LANGUAGE_LABELS = {
    html: 'HTML',
    htm: 'HTML',
    xhtml: 'XHTML',
    'html-preview': 'HTML Preview',
    'html-artifact': 'HTML Artifact',
    artifact: 'Artifact',
    web: 'Web',
    css: 'CSS',
    scss: 'SCSS',
    less: 'Less',
    javascript: 'JavaScript',
    js: 'JavaScript',
    jsx: 'JSX',
    typescript: 'TypeScript',
    ts: 'TypeScript',
    tsx: 'TSX',
    json: 'JSON',
    jsonc: 'JSONC',
    yaml: 'YAML',
    yml: 'YAML',
    xml: 'XML',
    svg: 'SVG',
    mermaid: 'Mermaid',
    markdown: 'Markdown',
    md: 'Markdown',
    python: 'Python',
    py: 'Python',
    java: 'Java',
    kotlin: 'Kotlin',
    c: 'C',
    cpp: 'C++',
    'c++': 'C++',
    csharp: 'C#',
    'c#': 'C#',
    cs: 'C#',
    go: 'Go',
    rust: 'Rust',
    rs: 'Rust',
    php: 'PHP',
    ruby: 'Ruby',
    rb: 'Ruby',
    swift: 'Swift',
    bash: 'Bash',
    shell: 'Shell',
    sh: 'Shell',
    zsh: 'Zsh',
    powershell: 'PowerShell',
    ps1: 'PowerShell',
    sql: 'SQL',
    graphql: 'GraphQL',
    dockerfile: 'Dockerfile',
    lua: 'Lua',
    r: 'R',
    dart: 'Dart',
    scala: 'Scala',
    perl: 'Perl',
    plaintext: 'Text',
    text: 'Text',
    txt: 'Text',
};

const HIGHLIGHT_ALIASES = {
    'html-preview': 'html',
    'html-artifact': 'html',
    artifact: 'html',
    web: 'html',
    htm: 'html',
    xhtml: 'html',
    svg: 'xml',
    js: 'javascript',
    jsx: 'javascript',
    ts: 'typescript',
    tsx: 'typescript',
    py: 'python',
    rb: 'ruby',
    sh: 'bash',
    shell: 'bash',
    zsh: 'bash',
    yml: 'yaml',
    md: 'markdown',
    'c++': 'cpp',
    'c#': 'csharp',
    cs: 'csharp',
    objc: 'objectivec',
    'objective-c': 'objectivec',
    ps1: 'powershell',
    pwsh: 'powershell',
    jsonc: 'json',
    json5: 'json',
    plaintext: 'text',
    txt: 'text',
    plain: 'text',
};

const RENDER_KINDS = {
    html: 'html',
    htm: 'html',
    xhtml: 'html',
    'html-preview': 'html',
    'html-artifact': 'html',
    artifact: 'html',
    web: 'html',
    svg: 'svg',
    mermaid: 'mermaid',
    mmd: 'mermaid',
};

const PLAIN_LANGUAGES = new Set(['text', 'plaintext', 'plain', 'txt', 'mermaid', 'mmd']);

const PREVIEW_INFO = {
    html: {
        panelTitle: 'HTML 实时预览',
        action: '预览',
        short: 'HTML',
        iframeTitle: 'HTML 预览',
    },
    svg: {
        panelTitle: 'SVG 预览',
        action: '预览',
        short: 'SVG',
        iframeTitle: 'SVG 预览',
    },
    mermaid: {
        panelTitle: 'Mermaid 图表',
        action: '渲染',
        short: 'Mermaid',
        iframeTitle: 'Mermaid 图表',
    },
};

const FILE_EXTENSIONS = {
    html: 'html',
    htm: 'html',
    xhtml: 'xhtml',
    'html-preview': 'html',
    'html-artifact': 'html',
    artifact: 'html',
    web: 'html',
    svg: 'svg',
    mermaid: 'mmd',
    mmd: 'mmd',
    javascript: 'js',
    js: 'js',
    jsx: 'jsx',
    typescript: 'ts',
    ts: 'ts',
    tsx: 'tsx',
    python: 'py',
    py: 'py',
    ruby: 'rb',
    rb: 'rb',
    bash: 'sh',
    shell: 'sh',
    sh: 'sh',
    zsh: 'sh',
    powershell: 'ps1',
    ps1: 'ps1',
    yaml: 'yml',
    yml: 'yml',
    markdown: 'md',
    md: 'md',
    jsonc: 'json',
    json5: 'json',
    css: 'css',
    scss: 'scss',
    csharp: 'cs',
    'c#': 'cs',
    cs: 'cs',
    cpp: 'cpp',
    'c++': 'cpp',
    c: 'c',
    objectivec: 'm',
    'objective-c': 'm',
    go: 'go',
    rust: 'rs',
    rs: 'rs',
    kotlin: 'kt',
    java: 'java',
    php: 'php',
    swift: 'swift',
    dart: 'dart',
    lua: 'lua',
    r: 'r',
    scala: 'scala',
    perl: 'pl',
    sql: 'sql',
    graphql: 'graphql',
    dockerfile: 'Dockerfile',
    xml: 'xml',
};

let settings = { ...DEFAULT_SETTINGS };
let highlighter = null;
let highlighterPromise = null;
let activeTheme = 'dark';
let chatObserver = null;
let scanTimer = null;
let suppressScan = false;
let modalElement = null;
let modalState = null;
let lastFocusedElement = null;

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function normalizeLanguage(language) {
    return String(language || '')
        .trim()
        .toLowerCase()
        .replace(/^language-/, '')
        .replace(/^lang-/, '')
        .replace(/^text\//, '')
        .replace(/^application\//, '');
}

function toHighlightLanguage(language) {
    const normalized = normalizeLanguage(language);
    return HIGHLIGHT_ALIASES[normalized] || normalized;
}

function languageLabel(language, detected, kind) {
    const normalized = normalizeLanguage(language);
    const detectedNormalized = normalizeLanguage(detected);

    if (!normalized) {
        if (kind === 'html') return 'HTML';
        if (kind === 'svg') return 'SVG';
        if (kind === 'mermaid') return 'Mermaid';
        if (detectedNormalized) return LANGUAGE_LABELS[detectedNormalized] || detectedNormalized.toUpperCase();
        return 'TEXT';
    }

    const effective = normalized || detectedNormalized;
    if (LANGUAGE_LABELS[effective]) return LANGUAGE_LABELS[effective];
    if (kind === 'html' && PLAIN_LANGUAGES.has(effective)) return 'HTML';
    return effective.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function parseRenderLanguages() {
    return new Set(
        String(settings.renderLanguages || '')
            .split(/[\s,;]+/)
            .map(normalizeLanguage)
            .filter(Boolean),
    );
}

function getRenderKind(language) {
    const normalized = normalizeLanguage(language);
    const allowed = parseRenderLanguages();
    if (!allowed.size) return null;

    if (normalized && allowed.has(normalized)) {
        return RENDER_KINDS[normalized] || 'html';
    }

    const canonical = toHighlightLanguage(normalized);
    if (canonical && allowed.has(canonical)) {
        return RENDER_KINDS[canonical] || 'html';
    }

    return null;
}

function guessRenderKind(raw, language) {
    const explicit = getRenderKind(language);
    if (explicit) return explicit;
    if (language) return null;

    const allowed = parseRenderLanguages();
    const text = String(raw || '').trimStart();

    if (allowed.has('html') && /^(?:<!doctype\s+html\b|<html[\s>])/i.test(text)) {
        return 'html';
    }

    if (allowed.has('svg') && /^(?:<\?xml[^>]*\?>\s*)?(?:<!doctype\s+svg\b[^>]*>\s*)?<svg[\s>]/i.test(text)) {
        return 'svg';
    }

    return null;
}

function detectLanguage(code, pre) {
    const classText = `${code.className || ''} ${pre?.className || ''}`;
    const classMatch = classText.match(/(?:^|\s)(?:language|lang)-([^\s]+)/i);
    if (classMatch?.[1]) return normalizeLanguage(classMatch[1]);

    const dataLanguage = code.getAttribute('data-language') || code.getAttribute('data-lang') || pre?.getAttribute('data-language');
    if (dataLanguage) return normalizeLanguage(dataLanguage);

    return '';
}

function countLines(text) {
    return String(text).split('\n').length;
}

function byteLength(text) {
    try {
        return new TextEncoder().encode(text).length;
    } catch {
        return new Blob([text]).size;
    }
}

function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function parseCssColor(value) {
    const text = String(value || '').trim();
    if (!text) return null;

    const rgbMatch = text.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    if (rgbMatch) {
        return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
    }

    const hexMatch = text.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hexMatch) {
        const hex = hexMatch[1];
        if (hex.length === 3) {
            return [parseInt(hex[0] + hex[0], 16), parseInt(hex[1] + hex[1], 16), parseInt(hex[2] + hex[2], 16)];
        }
        return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
    }

    return null;
}

function resolveTheme() {
    if (settings.theme !== 'auto') return settings.theme;

    const body = document.body;
    const root = document.documentElement;
    if (body?.classList.contains('light') || root?.classList.contains('light')) return 'light';
    if (body?.classList.contains('dark') || root?.classList.contains('dark')) return 'dark';

    let colorText = getComputedStyle(root).getPropertyValue('--SmartThemeBodyColor').trim();
    if (!colorText) colorText = body ? getComputedStyle(body).color : '';
    const rgb = parseCssColor(colorText);

    if (rgb) {
        const luminance = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
        return luminance > 0.55 ? 'dark' : 'light';
    }

    return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function applyTheme() {
    activeTheme = resolveTheme();
    document.documentElement.setAttribute('data-cf-theme', activeTheme);
}

function applyCustomCss() {
    let style = document.getElementById('cf_user_css');
    if (!style) {
        style = document.createElement('style');
        style.id = 'cf_user_css';
        document.head.appendChild(style);
    }
    style.textContent = settings.customCss || '';
}

function sandboxLabel() {
    return settings.sandbox === 'free' ? '自由模式' : '安全沙箱';
}

function getSandboxValue() {
    const standard = 'allow-scripts allow-forms allow-modals allow-popups allow-downloads allow-pointer-lock';
    if (settings.sandbox !== 'free') return standard;

    return `${standard} allow-same-origin allow-top-navigation-by-user-activation allow-presentation allow-orientation-lock`;
}

function hideModal() {
    if (!modalElement) return;
    modalElement.hidden = true;
    document.body.classList.remove('cf-modal-open');
    const frame = modalElement.querySelector('#cf_modal_frame');
    if (frame) {
        try {
            frame.srcdoc = '';
        } catch {
            // Ignore.
        }
    }
    modalState = null;

    if (lastFocusedElement instanceof HTMLElement && document.contains(lastFocusedElement)) {
        try {
            lastFocusedElement.focus({ preventScroll: true });
        } catch {
            // Ignore.
        }
    }
    lastFocusedElement = null;
}

function updateModalFrame() {
    if (!modalState || !modalElement) return;
    const frame = modalElement.querySelector('#cf_modal_frame');
    if (!frame) return;
    frame.setAttribute('sandbox', getSandboxValue());
    frame.setAttribute('title', modalState.title || '预览');
    frame.srcdoc = buildPreviewDocument(modalState.raw, modalState.kind, modalState.state);
}

function showModal(raw, kind, title, state) {
    ensureModal();
    lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    modalState = { raw, kind, title, state };
    modalElement.querySelector('#cf_modal_title').textContent = title || '预览';
    modalElement.hidden = false;
    document.body.classList.add('cf-modal-open');
    updateModalFrame();
    const closeButton = modalElement.querySelector('[data-cf-modal-action="close"]');
    closeButton?.focus({ preventScroll: true });
}

function openInNewTab(raw, kind, state) {
    const html = buildPreviewDocument(raw, kind, state);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    // With "noopener" the return value is intentionally null in most browsers,
    // so keep the blob alive for a while and let the new tab load it.
    window.open(url, '_blank', 'noopener,noreferrer');
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function ensureModal() {
    if (modalElement) return modalElement;

    const modal = document.createElement('div');
    modal.id = 'cf_modal';
    modal.className = 'cf-modal';
    modal.hidden = true;
    modal.innerHTML = `
        <div class="cf-modal-backdrop" data-cf-modal-action="close"></div>
        <section class="cf-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="cf_modal_title">
            <header class="cf-modal-header">
                <div class="cf-modal-title-wrap">
                    <span class="cf-modal-mark">CF</span>
                    <span class="cf-modal-title" id="cf_modal_title">预览</span>
                </div>
                <div class="cf-modal-actions">
                    <button type="button" class="cf-btn" data-cf-modal-action="reload">刷新</button>
                    <button type="button" class="cf-btn" data-cf-modal-action="newtab">新窗口</button>
                    <button type="button" class="cf-btn cf-modal-close" data-cf-modal-action="close" aria-label="关闭预览">关闭 ✕</button>
                </div>
            </header>
            <div class="cf-modal-body">
                <iframe id="cf_modal_frame" class="cf-modal-frame" sandbox="" referrerpolicy="no-referrer"></iframe>
            </div>
        </section>
    `;

    modal.addEventListener('click', (event) => {
        const target = event.target instanceof Element ? event.target : null;
        const actionElement = target?.closest('[data-cf-modal-action]');
        if (!actionElement) return;

        const action = actionElement.getAttribute('data-cf-modal-action');
        if (action === 'close') {
            hideModal();
        } else if (action === 'reload') {
            updateModalFrame();
        } else if (action === 'newtab' && modalState) {
            openInNewTab(modalState.raw, modalState.kind, modalState.state);
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && modalElement && !modalElement.hidden) {
            hideModal();
        }
    });

    document.body.appendChild(modal);
    modalElement = modal;
    return modal;
}

function getMessageContext() {
    try {
        return getContext();
    } catch {
        return null;
    }
}

async function loadHighlighter() {
    if (globalThis.__codeforgeHljs) {
        highlighter = globalThis.__codeforgeHljs;
        return highlighter;
    }

    if (highlighterPromise) return highlighterPromise;

    highlighterPromise = new Promise((resolve) => {
        const fallback = () => {
            highlighter = globalThis.hljs && typeof globalThis.hljs.highlight === 'function' ? globalThis.hljs : null;
            resolve(highlighter);
        };

        const script = document.createElement('script');
        script.src = new URL('./vendor/highlight.min.js', import.meta.url).href;
        script.async = true;
        script.onload = () => {
            highlighter = globalThis.__codeforgeHljs || (globalThis.hljs && typeof globalThis.hljs.highlight === 'function' ? globalThis.hljs : null);
            resolve(highlighter);
        };
        script.onerror = fallback;
        document.head.appendChild(script);
    });

    return highlighterPromise;
}

function splitHtmlIntoLines(html) {
    const lines = [];
    const stack = [];
    let current = '';
    const tokenPattern = /(<span\b[^>]*>)|(<\/span>)|([^<]+)/gi;
    let match;

    while ((match = tokenPattern.exec(html)) !== null) {
        if (match[1]) {
            current += match[1];
            stack.push(match[1]);
        } else if (match[2]) {
            current += '</span>';
            if (stack.length) stack.pop();
        } else {
            const parts = match[3].split('\n');
            for (let i = 0; i < parts.length; i += 1) {
                current += parts[i];
                if (i < parts.length - 1) {
                    lines.push(current + '</span>'.repeat(stack.length));
                    current = stack.join('');
                }
            }
        }
    }

    lines.push(current);
    return lines;
}

function highlightSource(raw, language) {
    const normalized = normalizeLanguage(language);
    const plain = PLAIN_LANGUAGES.has(normalized);

    if (!settings.highlight || !highlighter) {
        return { html: escapeHtml(raw), detected: normalized || null, usedHighlight: false };
    }

    const canonical = toHighlightLanguage(normalized);
    let result = null;

    if (canonical && !plain && highlighter.getLanguage?.(canonical)) {
        try {
            result = highlighter.highlight(raw, { language: canonical, ignoreIllegals: true });
        } catch {
            result = null;
        }
    }

    if (!result && settings.autoDetect && !plain) {
        const lineCount = countLines(raw);
        if (raw.length <= MAX_AUTO_DETECT_CHARS && lineCount <= MAX_AUTO_DETECT_LINES) {
            try {
                const auto = highlighter.highlightAuto(raw);
                if (auto?.value) {
                    return { html: auto.value, detected: auto.language || null, usedHighlight: true };
                }
            } catch {
                // Fall through to plain text.
            }
        }
    }

    if (result?.value) {
        return {
            html: result.value,
            detected: result.language || canonical || null,
            usedHighlight: true,
        };
    }

    return { html: escapeHtml(raw), detected: normalized || null, usedHighlight: false };
}

function makeLineHtml(html) {
    const lines = splitHtmlIntoLines(html);
    return lines
        .map((line, index) => `<span class="cf-line" data-line="${index + 1}">${line || '&nbsp;'}</span>`)
        .join('');
}

function renderCode(state) {
    const highlighted = highlightSource(state.raw, state.sourceLanguage);
    state.detectedLanguage = highlighted.detected;
    state.label = languageLabel(state.sourceLanguage, highlighted.detected, state.kind, state.raw);
    state.lineCount = countLines(state.raw);
    state.highlighted = highlighted.usedHighlight;
    state.canFormatJson = ['json', 'jsonc', 'json5'].includes(normalizeLanguage(state.sourceLanguage))
        || ['json', 'jsonc', 'json5'].includes(normalizeLanguage(highlighted.detected));

    if (settings.lineNumbers && state.lineCount <= MAX_LINE_WRAP) {
        state.code.innerHTML = makeLineHtml(highlighted.html);
        state.hasLineWrappers = true;
    } else {
        state.code.innerHTML = highlighted.html;
        state.hasLineWrappers = false;
    }

    state.code.className = `cf-code-content${highlighted.usedHighlight ? ' hljs' : ''}`;
    state.code.dataset.cfLanguage = state.label;
    // Keep SillyTavern's addCopyToCodeBlocks() from re-highlighting (and thereby
    // flattening) our line-number markup when it runs after us on some ST builds.
    state.code.dataset.highlighted = 'yes';
}

function languageFileExtension(state) {
    const candidates = [
        state.sourceLanguage,
        state.detectedLanguage,
    ].map(normalizeLanguage).filter(Boolean);

    if (state.kind === 'html') return 'html';
    if (state.kind === 'svg') return 'svg';
    if (state.kind === 'mermaid') return 'mmd';

    for (const candidate of candidates) {
        if (FILE_EXTENSIONS[candidate]) return FILE_EXTENSIONS[candidate];
    }

    const fallback = candidates[0]?.replace(/[^a-z0-9+#-]/gi, '');
    return fallback || 'txt';
}

function fileMime(extension) {
    if (extension === 'html') return 'text/html;charset=utf-8';
    if (extension === 'svg') return 'image/svg+xml;charset=utf-8';
    if (extension === 'json') return 'application/json;charset=utf-8';
    if (extension === 'css') return 'text/css;charset=utf-8';
    if (extension === 'js') return 'text/javascript;charset=utf-8';
    if (extension === 'md') return 'text/markdown;charset=utf-8';
    return 'text/plain;charset=utf-8';
}

function flashButton(button, text, duration = 1500) {
    if (!button) return;
    if (button._cfFlashTimer) window.clearTimeout(button._cfFlashTimer);
    if (!button._cfOriginalText) button._cfOriginalText = button.textContent;
    button.textContent = text;
    button.classList.add('cf-flash');
    button._cfFlashTimer = window.setTimeout(() => {
        button.textContent = button._cfOriginalText || button.textContent;
        button._cfOriginalText = null;
        button._cfFlashTimer = null;
        button.classList.remove('cf-flash');
    }, duration);
}

async function copyText(text, button) {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
        } else {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.style.position = 'fixed';
            textarea.style.left = '-9999px';
            textarea.style.top = '0';
            document.body.appendChild(textarea);
            textarea.select();
            const ok = document.execCommand('copy');
            textarea.remove();
            if (!ok) throw new Error('execCommand failed');
        }
        flashButton(button, '已复制');
    } catch {
        flashButton(button, '复制失败', 1800);
    }
}

function downloadText(text, extension, button) {
    try {
        const blob = new Blob([text], { type: fileMime(extension) });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `codeforge-${Date.now()}.${extension}`;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        flashButton(button, '已下载');
    } catch {
        flashButton(button, '下载失败', 1800);
    }
}

function makeFragmentDocument(raw) {
    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
html{color-scheme:light}
body{margin:0;padding:16px;background:#fff;color:#111;font-family:system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif;line-height:1.5}
*,*::before,*::after{box-sizing:border-box}
</style>
</head>
<body>${raw}</body>
</html>`;
}

function makeSvgDocument(raw) {
    const cleaned = String(raw)
        .replace(/^\s*<\?xml[^>]*\?>\s*/i, '')
        .replace(/^\s*<!DOCTYPE\s+svg[^>]*>\s*/i, '');

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
html,body{margin:0;min-height:100%;background:#fff}
body{display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box}
svg{max-width:100%;max-height:100%;height:auto;width:auto}
</style>
</head>
<body>${cleaned}</body>
</html>`;
}

function makeMermaidDocument(raw) {
    const theme = activeTheme === 'light' ? 'default' : 'dark';
    const vendorUrl = new URL('./vendor/mermaid.min.js', import.meta.url).href;
    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
html,body{margin:0;min-height:100%;background:${theme === 'light' ? '#ffffff' : '#0d1117'};color:${theme === 'light' ? '#24292f' : '#e6edf3'}}
body{padding:16px;font-family:system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif}
.cf-mermaid-root{display:flex;align-items:center;justify-content:center;min-height:calc(100vh - 32px);overflow:auto}
.mermaid{max-width:100%}
.cf-mermaid-error{max-width:680px;margin:0 auto;padding:14px 16px;border:1px solid #f85149;border-radius:10px;background:${theme === 'light' ? '#fff5f5' : '#2d1114'};color:${theme === 'light' ? '#b42318' : '#ffb4a9'};font-size:14px;line-height:1.6;white-space:pre-wrap}
</style>
</head>
<body>
<div class="cf-mermaid-root"><pre class="mermaid">${escapeHtml(raw)}</pre></div>
<script src="${escapeHtml(vendorUrl)}"></script>
<script>
(async () => {
    try {
        if (!globalThis.mermaid) {
            await new Promise((resolve, reject) => {
                const script = document.createElement('script');
                const timer = window.setTimeout(() => reject(new Error('加载 Mermaid 超时（本地文件与 CDN 均不可用）')), 20000);
                script.src = 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js';
                script.onload = () => { window.clearTimeout(timer); resolve(); };
                script.onerror = () => { window.clearTimeout(timer); reject(new Error('Mermaid 脚本加载失败')); };
                document.head.appendChild(script);
            });
        }
        if (!globalThis.mermaid) throw new Error('Mermaid 脚本加载失败');

        globalThis.mermaid.initialize({
            startOnLoad: false,
            securityLevel: 'strict',
            theme: '${theme}',
            fontFamily: 'system-ui, -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif',
        });
        await globalThis.mermaid.run({ nodes: Array.from(document.querySelectorAll('.mermaid')) });
        parent.postMessage({ __codeforge: true, kind: 'mermaid', status: 'ready' }, '*');
    } catch (error) {
        const root = document.querySelector('.cf-mermaid-root');
        if (root) {
            root.innerHTML = '';
            const box = document.createElement('div');
            box.className = 'cf-mermaid-error';
            box.textContent = 'Mermaid 渲染失败。可能是语法有误，或脚本无法加载。\\n\\n' + (error && error.message ? error.message : String(error));
            root.appendChild(box);
        }
        parent.postMessage({ __codeforge: true, kind: 'mermaid', status: 'error', message: error && error.message ? error.message : String(error) }, '*');
        console.error(error);
    }
})();
</script>
</body>
</html>`;
}

function buildPreviewDocument(raw, kind, state) {
    if (kind === 'html') {
        if (/<!doctype\s+html\b|<html[\s>]/i.test(raw)) return raw;
        return makeFragmentDocument(raw);
    }
    if (kind === 'svg') return makeSvgDocument(raw);
    if (kind === 'mermaid') return makeMermaidDocument(raw);
    return makeFragmentDocument(raw);
}

function updatePreviewButton(state) {
    const button = state.toolbar?.querySelector('[data-cf-action="preview"]');
    if (!button) return;
    const open = Boolean(state.preview?.open);
    button.classList.toggle('is-active', open);
    button.setAttribute('aria-pressed', String(open));
}

function updateBlockUi(wrapper, state) {
    const isLong = state.lineCount > settings.collapseLines;
    const collapsed = Boolean(state.collapsed) && isLong;

    wrapper.style.setProperty('--cf-collapse-lines', String(settings.collapseLines));
    wrapper.style.setProperty('--cf-gutter', `${Math.max(2.6, String(state.lineCount).length * 0.62 + 1.25)}em`);
    wrapper.classList.toggle('cf-wrap', Boolean(state.wrap));
    wrapper.classList.toggle('cf-collapsed', collapsed);

    const foldButton = state.toolbar?.querySelector('[data-cf-action="fold"]');
    if (foldButton) {
        foldButton.textContent = collapsed ? '展开' : '折叠';
        foldButton.setAttribute('aria-expanded', String(!collapsed));
        foldButton.setAttribute('title', collapsed ? '展开全部代码' : '折叠长代码');
    }

    const moreButton = state.more?.querySelector('[data-cf-action="fold"]');
    if (moreButton) {
        moreButton.textContent = `展开全部（${state.lineCount} 行）`;
    }

    const wrapButton = state.toolbar?.querySelector('[data-cf-action="wrap"]');
    if (wrapButton) {
        wrapButton.classList.toggle('is-active', Boolean(state.wrap));
        wrapButton.setAttribute('aria-pressed', String(Boolean(state.wrap)));
    }

    updatePreviewButton(state);
}

function buildToolbarHtml(state) {
    const info = state.kind ? PREVIEW_INFO[state.kind] : null;
    const canFold = state.lineCount > settings.collapseLines;
    const meta = `${state.lineCount} 行 · ${formatBytes(byteLength(state.raw))}`;
    const previewButton = info
        ? `<button type="button" class="cf-btn cf-btn-primary" data-cf-action="preview" aria-pressed="${Boolean(state.preview?.open)}" title="在酒馆内打开${escapeHtml(info.iframeTitle)}">▶ ${escapeHtml(info.action)}</button>`
        : '';
    const formatButton = state.canFormatJson
        ? '<button type="button" class="cf-btn" data-cf-action="format" title="格式化 JSON">格式化</button>'
        : '';
    const foldButton = canFold
        ? `<button type="button" class="cf-btn" data-cf-action="fold" aria-expanded="${!state.collapsed}" title="${state.collapsed ? '展开全部代码' : '折叠长代码'}">${state.collapsed ? '展开' : '折叠'}</button>`
        : '';

    return `
        <div class="cf-toolbar-left">
            <span class="cf-lang" title="检测到的语言"><span class="cf-lang-dot"></span>${escapeHtml(state.label)}</span>
            <span class="cf-meta">${escapeHtml(meta)}</span>
        </div>
        <div class="cf-toolbar-actions">
            ${formatButton}
            ${previewButton}
            <button type="button" class="cf-btn${state.wrap ? ' is-active' : ''}" data-cf-action="wrap" aria-pressed="${Boolean(state.wrap)}" title="切换自动换行">换行</button>
            ${foldButton}
            <button type="button" class="cf-btn" data-cf-action="copy" title="复制代码">复制</button>
            <button type="button" class="cf-btn" data-cf-action="download" title="下载代码">下载</button>
        </div>
    `;
}

function createToolbar(state) {
    const toolbar = document.createElement('div');
    toolbar.className = 'cf-toolbar';
    toolbar.innerHTML = buildToolbarHtml(state);
    return toolbar;
}

function refreshToolbar(state) {
    if (!state.toolbar) return;
    const next = createToolbar(state);
    state.toolbar.replaceWith(next);
    state.toolbar = next;
}

function previewHint(open) {
    return open ? '点击收起' : '点击展开';
}

function ensurePreviewFrame(wrapper, state) {
    const preview = state.preview;
    if (!preview) return;

    if (preview.iframe && preview.frameWrap.contains(preview.iframe)) return;

    const info = PREVIEW_INFO[state.kind] || PREVIEW_INFO.html;
    preview.frameWrap.replaceChildren();
    preview.frameWrap.classList.add('cf-loading');
    preview.frameWrap.dataset.cfState = 'loading';

    const status = preview.panel.querySelector('.cf-artifact-status');
    if (status) status.textContent = state.kind === 'mermaid' ? '正在加载图表…' : '正在渲染…';

    const iframe = document.createElement('iframe');
    iframe.className = 'cf-artifact-frame';
    iframe.setAttribute('sandbox', getSandboxValue());
    iframe.setAttribute('referrerpolicy', 'no-referrer');
    iframe.setAttribute('title', info.iframeTitle);
    iframe._cfPreview = { state, preview };
    iframe.addEventListener('load', () => {
        // Mermaid keeps loading modules from its CDN after the document load.
        // It reports back through postMessage when the diagram is actually ready.
        if (state.kind === 'mermaid') return;
        preview.frameWrap.classList.remove('cf-loading');
        preview.frameWrap.dataset.cfState = 'ready';
        if (status) status.textContent = '已渲染';
    });

    preview.frameWrap.appendChild(iframe);
    preview.iframe = iframe;
    iframe.srcdoc = buildPreviewDocument(state.raw, state.kind, state);
}

function setPreviewOpen(wrapper, state, open, options = {}) {
    const preview = state.preview;
    if (!preview) return;

    const nextOpen = Boolean(open);
    preview.open = nextOpen;
    preview.panel.classList.toggle('cf-open', nextOpen);
    preview.toggle.setAttribute('aria-expanded', String(nextOpen));
    preview.body.hidden = !nextOpen;

    const hint = preview.toggle.querySelector('.cf-artifact-hint');
    if (hint) hint.textContent = previewHint(nextOpen);

    if (nextOpen) {
        ensurePreviewFrame(wrapper, state);
        if (options.scroll) {
            preview.panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    } else if (preview.iframe) {
        preview.iframe.remove();
        preview.iframe = null;
        preview.frameWrap.replaceChildren();
        preview.frameWrap.classList.remove('cf-loading');
        preview.frameWrap.dataset.cfState = 'closed';
        const status = preview.panel.querySelector('.cf-artifact-status');
        if (status) status.textContent = '已收起';
    }

    updatePreviewButton(state);
}

function createPreview(wrapper, state, openNow = false) {
    if (state.preview) return state.preview;
    if (!state.kind) return null;

    const info = PREVIEW_INFO[state.kind] || PREVIEW_INFO.html;
    const panel = document.createElement('div');
    panel.className = 'cf-artifact';
    panel.dataset.cfKind = state.kind;
    panel.innerHTML = `
        <button type="button" class="cf-artifact-toggle" aria-expanded="false" title="展开或收起预览">
            <span class="cf-artifact-caret" aria-hidden="true">▶</span>
            <span class="cf-artifact-title">${escapeHtml(info.panelTitle)}</span>
            <span class="cf-artifact-badge">${escapeHtml(sandboxLabel())}</span>
            <span class="cf-artifact-spacer"></span>
            <span class="cf-artifact-hint">点击展开</span>
        </button>
        <div class="cf-artifact-body" hidden>
            <div class="cf-artifact-toolbar">
                <span class="cf-artifact-type">${escapeHtml(info.short)}</span>
                <span class="cf-artifact-status">准备就绪</span>
                <span class="cf-artifact-spacer"></span>
                <button type="button" class="cf-btn" data-cf-artifact-action="reload" title="重新渲染">刷新</button>
                <button type="button" class="cf-btn" data-cf-artifact-action="newtab" title="在新标签页打开完整页面">新窗口</button>
                <button type="button" class="cf-btn" data-cf-artifact-action="fullscreen" title="在酒馆内全屏预览">全屏</button>
                <button type="button" class="cf-btn" data-cf-artifact-action="close" title="收起并停止预览">收起</button>
            </div>
            <div class="cf-artifact-frame-wrap" data-cf-state="closed"></div>
        </div>
    `;

    const preview = {
        panel,
        toggle: panel.querySelector('.cf-artifact-toggle'),
        body: panel.querySelector('.cf-artifact-body'),
        frameWrap: panel.querySelector('.cf-artifact-frame-wrap'),
        iframe: null,
        open: false,
    };
    state.preview = preview;
    wrapper.appendChild(panel);
    ensureCodeClickBindings(wrapper, state);

    if (openNow) setPreviewOpen(wrapper, state, true);
    updatePreviewButton(state);
    return preview;
}

function updateCollapseAfterFormat(state) {
    if (state.lineCount <= settings.collapseLines) {
        state.collapsed = false;
    }
    if (state.lineCount > settings.collapseLines && state.collapsed === undefined) {
        state.collapsed = Boolean(settings.collapseLong);
    }
}

function formatJson(button, state) {
    try {
        const formatted = JSON.stringify(JSON.parse(state.raw), null, 2);
        state.raw = formatted;
        renderCode(state);
        updateCollapseAfterFormat(state);
        refreshToolbar(state);
        updateBlockUi(state.wrapper, state);
        if (state.preview) {
            if (state.preview.open) {
                state.preview.iframe?.remove();
                state.preview.iframe = null;
                ensurePreviewFrame(state.wrapper, state);
            } else {
                state.preview.frameWrap.replaceChildren();
                state.preview.iframe = null;
            }
        }
        const nextButton = state.toolbar?.querySelector('[data-cf-action="format"]') || button;
        flashButton(nextButton, '已格式化');
    } catch {
        flashButton(button, '不是有效 JSON', 1800);
    }
}

function downloadStateCode(button, state) {
    const extension = languageFileExtension(state);
    downloadText(state.raw, extension, button);
}

function createArtifactToggleHandler(wrapper, state) {
    return (event) => {
        const target = event.target instanceof Element ? event.target : null;
        const actionElement = target?.closest('[data-cf-artifact-action]');
        if (!actionElement) return;
        event.preventDefault();
        event.stopPropagation();

        const action = actionElement.getAttribute('data-cf-artifact-action');
        if (action === 'close') {
            setPreviewOpen(wrapper, state, false);
        } else if (action === 'reload') {
            if (state.preview?.open) {
                state.preview.iframe?.remove();
                state.preview.iframe = null;
                ensurePreviewFrame(wrapper, state);
            }
        } else if (action === 'fullscreen') {
            openFullscreen(wrapper, state);
        } else if (action === 'newtab') {
            openInNewTab(state.raw, state.kind, state);
        }
    };
}

function openFullscreen(wrapper, state) {
    if (!state.kind) return;
    const info = PREVIEW_INFO[state.kind] || PREVIEW_INFO.html;
    showModal(state.raw, state.kind, info.panelTitle, state);
}

function ensureCodeClickBindings(wrapper, state) {
    const preview = state.preview;
    if (!preview || preview.bound) return;
    preview.bound = true;
    preview.panel.addEventListener('click', createArtifactToggleHandler(wrapper, state));
}

function enhanceCodeBlock(code) {
    if (!settings.enabled || code.closest('.cf-code')) return;
    const pre = code.closest('pre');
    if (!pre || pre.closest('.cf-code')) return;

    const raw = String(code.textContent || '').replace(/\r\n?/g, '\n');
    if (!raw.trim()) return;

    const sourceLanguage = detectLanguage(code, pre);
    const kind = guessRenderKind(raw, sourceLanguage);

    const state = {
        wrapper: null,
        pre,
        code,
        raw,
        sourceLanguage,
        detectedLanguage: '',
        label: 'TEXT',
        kind,
        lineCount: countLines(raw),
        collapsed: false,
        wrap: Boolean(settings.wrap),
        canFormatJson: false,
        toolbar: null,
        more: null,
        preview: null,
        originalCodeClass: code.className,
        originalRaw: raw,
        originalPreClass: pre.className,
    };

    const wrapper = document.createElement('div');
    wrapper.className = 'cf-code';
    wrapper.dataset.cfLanguage = sourceLanguage || 'text';
    wrapper.dataset.cfKind = kind || 'code';
    state.wrapper = wrapper;

    const parent = pre.parentNode;
    if (!parent) return;

    parent.insertBefore(wrapper, pre);
    pre.classList.add('cf-pre');
    wrapper.appendChild(pre);

    try {
        renderCode(state);
        state.collapsed = Boolean(settings.collapseLong) && state.lineCount > settings.collapseLines;

        state.toolbar = createToolbar(state);
        wrapper.insertBefore(state.toolbar, pre);

        if (state.lineCount > settings.collapseLines) {
            const more = document.createElement('div');
            more.className = 'cf-more';
            more.innerHTML = `<button type="button" class="cf-btn cf-more-btn" data-cf-action="fold">展开全部（${state.lineCount} 行）</button>`;
            wrapper.appendChild(more);
            state.more = more;
        }

        if (state.kind && settings.autoPreview) {
            createPreview(wrapper, state, Boolean(settings.previewOpen));
        }

        // Store after children are built; handlers can safely look up the state now.
        wrapper._cfState = state;

        updateBlockUi(wrapper, state);

        if (state.preview) {
            ensureCodeClickBindings(wrapper, state);
        }
    } catch (error) {
        console.error(`[${MODULE_NAME}] Failed to render code block`, error);
        // Best-effort rollback so a half-built wrapper never traps the original code.
        if (state.preview?.panel?.parentNode) {
            state.preview.panel.remove();
            state.preview = null;
        }
        state.toolbar?.remove();
        state.more?.remove();
        pre.classList.remove('cf-pre');
        if (pre.parentNode === wrapper) {
            parent.insertBefore(pre, wrapper);
        }
        wrapper.remove();
        code.className = state.originalCodeClass;
        code.textContent = state.originalRaw;
        code.removeAttribute('data-highlighted');
    }
}

function isGenerating() {
    try {
        return Boolean(getContext()?.streamingProcessor);
    } catch {
        return false;
    }
}

function scanAll() {
    if (!settings.enabled || suppressScan) return;
    if (isGenerating()) {
        // Re-rendering a message on every token is wasteful and can fight with
        // SillyTavern's own code-block pass. Wait for generation to finish.
        scheduleScan(500);
        return;
    }
    const chat = document.getElementById('chat');
    if (!chat) return;

    const codes = chat.querySelectorAll('pre > code');
    for (const code of codes) {
        if (code.closest('.cf-code')) continue;
        try {
            enhanceCodeBlock(code);
        } catch (error) {
            console.error(`[${MODULE_NAME}] Code block scan failed`, error);
        }
    }
}

function scheduleScan(delay = 350) {
    if (!settings.enabled) return;
    if (scanTimer) window.clearTimeout(scanTimer);
    scanTimer = window.setTimeout(() => {
        scanTimer = null;
        scanAll();
    }, delay);
}

function observeChat() {
    const chat = document.getElementById('chat');
    if (!chat) {
        window.setTimeout(observeChat, 500);
        return;
    }

    if (chatObserver) chatObserver.disconnect();
    chatObserver = new MutationObserver(() => {
        if (suppressScan) return;
        scheduleScan(400);
    });
    chatObserver.observe(chat, { childList: true, subtree: true, characterData: true });
}

function teardownAll() {
    if (scanTimer) {
        window.clearTimeout(scanTimer);
        scanTimer = null;
    }
    hideModal();

    const wrappers = document.querySelectorAll('#chat .cf-code');
    for (const wrapper of wrappers) {
        const state = wrapper._cfState;
        if (state?.pre && state?.code) {
            try {
                state.code.className = state.originalCodeClass;
                state.code.textContent = state.originalRaw;
                state.code.removeAttribute('data-cf-language');
                state.code.removeAttribute('data-highlighted');
                state.pre.className = state.originalPreClass;
                if (wrapper.parentNode) {
                    wrapper.parentNode.insertBefore(state.pre, wrapper);
                }
            } catch (error) {
                console.error(`[${MODULE_NAME}] Failed to restore code block`, error);
            }
        }
        wrapper.remove();
    }
}

function rebuildAll() {
    if (suppressScan) return;
    suppressScan = true;
    try {
        teardownAll();
        applyTheme();
    } finally {
        suppressScan = false;
    }
    if (settings.enabled) {
        scanAll();
        scheduleScan(50);
    }
}

function onWindowMessage(event) {
    const data = event.data;
    if (!data || data.__codeforge !== true || data.kind !== 'mermaid') return;

    const frames = document.querySelectorAll('iframe.cf-artifact-frame');
    for (const frame of frames) {
        if (frame.contentWindow !== event.source) continue;
        const preview = frame._cfPreview?.preview;
        const state = frame._cfPreview?.state;
        if (!preview || !state || state.kind !== 'mermaid' || preview.iframe !== frame) return;

        preview.frameWrap.classList.remove('cf-loading');
        preview.frameWrap.dataset.cfState = data.status === 'ready' ? 'ready' : 'error';
        const status = preview.panel.querySelector('.cf-artifact-status');
        if (status) status.textContent = data.status === 'ready' ? '已渲染' : '渲染失败';
        return;
    }
}

function registerLifecycleEvents() {
    const context = getMessageContext();
    const eventSource = context?.eventSource;
    const eventTypes = context?.eventTypes || context?.event_types || {};

    if (eventSource) {
        const rescanEventKeys = [
            'GENERATION_ENDED',
            'GENERATION_STOPPED',
            'CHARACTER_MESSAGE_RENDERED',
            'USER_MESSAGE_RENDERED',
            'MESSAGE_SWIPED',
            'MESSAGE_EDITED',
            'MESSAGE_UPDATED',
            'MESSAGE_DELETED',
            'CHAT_CHANGED',
            'CHAT_LOADED',
            'MORE_MESSAGES_LOADED',
        ];

        for (const key of rescanEventKeys) {
            const eventName = eventTypes[key];
            if (!eventName) continue;
            try {
                eventSource.on(eventName, () => scheduleScan(120));
            } catch (error) {
                console.warn(`[${MODULE_NAME}] Could not subscribe to ${key}`, error);
            }
        }

        const themeEventKeys = ['SETTINGS_UPDATED', 'THEME_CHANGED', 'POWER_USER_SETTINGS_UPDATED'];
        for (const key of themeEventKeys) {
            const eventName = eventTypes[key];
            if (!eventName) continue;
            try {
                eventSource.on(eventName, () => applyTheme());
            } catch (error) {
                console.warn(`[${MODULE_NAME}] Could not subscribe to ${key}`, error);
            }
        }
    }

    try {
        window.matchMedia?.('(prefers-color-scheme: light)').addEventListener?.('change', applyTheme);
    } catch {
        // Ignore environments without matchMedia event support.
    }
}

function getSettingsHtml() {
    return `
    <details id="cf_settings" class="cf-settings" open>
        <summary class="cf-settings-summary">
            <span class="cf-settings-mark" aria-hidden="true">CF</span>
            <span class="cf-settings-heading">
                <b>CodeForge 代码工坊</b>
                <small>代码美化 · 实时预览</small>
            </span>
            <span class="cf-settings-version">v${VERSION}</span>
        </summary>
        <div class="cf-settings-body">
            <p class="cf-settings-intro">自动接管 AI 消息里的代码块：语法高亮、行号、换行、折叠、复制、下载，以及 HTML / SVG / Mermaid 预览。所有处理都发生在本地浏览器。</p>

            <label class="cf-toggle-row">
                <span class="cf-toggle-copy"><b>启用扩展</b><small>关闭后会移除工具栏和预览，恢复原始代码块</small></span>
                <input type="checkbox" class="cf-check" id="cf_enabled">
                <span class="cf-switch-ui" aria-hidden="true"></span>
            </label>

            <div class="cf-section-title">代码显示</div>

            <label class="cf-toggle-row">
                <span class="cf-toggle-copy"><b>语法高亮</b><small>使用内置 highlight.js，支持 190+ 种语言</small></span>
                <input type="checkbox" class="cf-check" id="cf_highlight">
                <span class="cf-switch-ui" aria-hidden="true"></span>
            </label>

            <label class="cf-toggle-row">
                <span class="cf-toggle-copy"><b>自动识别语言</b><small>没有语言标记时尝试自动判断，可能误判</small></span>
                <input type="checkbox" class="cf-check" id="cf_autodetect">
                <span class="cf-switch-ui" aria-hidden="true"></span>
            </label>

            <label class="cf-toggle-row">
                <span class="cf-toggle-copy"><b>显示行号</b><small>关闭后可减少超长代码块的 DOM 开销</small></span>
                <input type="checkbox" class="cf-check" id="cf_line_numbers">
                <span class="cf-switch-ui" aria-hidden="true"></span>
            </label>

            <label class="cf-toggle-row">
                <span class="cf-toggle-copy"><b>默认自动换行</b><small>新代码块默认开启，单个代码块仍可手动切换</small></span>
                <input type="checkbox" class="cf-check" id="cf_wrap">
                <span class="cf-switch-ui" aria-hidden="true"></span>
            </label>

            <label class="cf-toggle-row">
                <span class="cf-toggle-copy"><b>自动折叠长代码</b><small>超过阈值时默认收起，可随时展开</small></span>
                <input type="checkbox" class="cf-check" id="cf_collapse_long">
                <span class="cf-switch-ui" aria-hidden="true"></span>
            </label>

            <label class="cf-field cf-field-inline">
                <span>折叠阈值</span>
                <input type="number" class="cf-input cf-number" id="cf_collapse_lines" min="4" max="200" step="1">
                <small>超过这个行数时可折叠</small>
            </label>

            <div class="cf-section-title">实时预览</div>

            <label class="cf-toggle-row">
                <span class="cf-toggle-copy"><b>自动生成预览面板</b><small>HTML / SVG / Mermaid 代码块下方会显示可展开的预览条</small></span>
                <input type="checkbox" class="cf-check" id="cf_auto_preview">
                <span class="cf-switch-ui" aria-hidden="true"></span>
            </label>

            <label class="cf-toggle-row">
                <span class="cf-toggle-copy"><b>预览默认展开</b><small>打开酒馆后立即加载所有自动预览，代码很多时可能变慢</small></span>
                <input type="checkbox" class="cf-check" id="cf_preview_open">
                <span class="cf-switch-ui" aria-hidden="true"></span>
            </label>

            <label class="cf-field">
                <span>可预览的语言</span>
                <input type="text" class="cf-input" id="cf_render_languages" spellcheck="false" placeholder="html, svg, mermaid">
                <small>用逗号分隔。默认包含 html、svg、mermaid、artifact 等，自定义语言会被当作 HTML 预览。</small>
            </label>

            <label class="cf-field">
                <span>预览沙箱</span>
                <select class="cf-input cf-select" id="cf_sandbox">
                    <option value="standard">安全沙箱（推荐）</option>
                    <option value="free">自由模式（允许同源，风险自负）</option>
                </select>
                <small>安全沙箱允许脚本、表单、弹窗、下载等，但禁止访问酒馆的 localStorage 和父页面。自由模式会额外加上 allow-same-origin；只对可信代码使用。</small>
            </label>

            <div class="cf-section-title">外观</div>

            <label class="cf-field">
                <span>代码主题</span>
                <select class="cf-input cf-select" id="cf_theme">
                    <option value="auto">自动（跟随酒馆明暗）</option>
                    <option value="dark">深邃黑</option>
                    <option value="light">明亮白</option>
                    <option value="neon">赛博霓虹</option>
                </select>
            </label>

            <label class="cf-field">
                <span>自定义 CSS（高级）</span>
                <textarea class="cf-input cf-textarea" id="cf_custom_css" spellcheck="false" placeholder=".cf-code { --cf-accent: #ff7a90; }"></textarea>
                <small>会注入到整个酒馆页面，可以自由覆盖本扩展甚至其他界面的样式。留空即可恢复。</small>
            </label>

            <div class="cf-settings-actions">
                <button type="button" class="cf-settings-btn cf-settings-btn-primary" id="cf_rescan">重新扫描当前聊天</button>
                <button type="button" class="cf-settings-btn" id="cf_reset">恢复默认</button>
            </div>
            <p class="cf-settings-foot">CodeForge ${VERSION} · 本地处理，不发送任何聊天内容</p>
        </div>
    </details>`;
}

function settingsElement(id) {
    return document.getElementById(id);
}

function clampCollapseLines(value) {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed)) return DEFAULT_SETTINGS.collapseLines;
    return Math.min(200, Math.max(4, parsed));
}

function syncSettingsUi() {
    const setChecked = (id, value) => {
        const element = settingsElement(id);
        if (element) element.checked = Boolean(value);
    };
    const setValue = (id, value) => {
        const element = settingsElement(id);
        if (element) element.value = value ?? '';
    };

    setChecked('cf_enabled', settings.enabled);
    setChecked('cf_highlight', settings.highlight);
    setChecked('cf_autodetect', settings.autoDetect);
    setChecked('cf_line_numbers', settings.lineNumbers);
    setChecked('cf_wrap', settings.wrap);
    setChecked('cf_collapse_long', settings.collapseLong);
    setChecked('cf_auto_preview', settings.autoPreview);
    setChecked('cf_preview_open', settings.previewOpen);
    setValue('cf_collapse_lines', settings.collapseLines);
    setValue('cf_render_languages', settings.renderLanguages);
    setValue('cf_theme', settings.theme);
    setValue('cf_sandbox', settings.sandbox);
    setValue('cf_custom_css', settings.customCss);
}

function readSettingsFromUi() {
    const checked = (id) => Boolean(settingsElement(id)?.checked);
    const value = (id) => settingsElement(id)?.value ?? '';

    settings.enabled = checked('cf_enabled');
    settings.highlight = checked('cf_highlight');
    settings.autoDetect = checked('cf_autodetect');
    settings.lineNumbers = checked('cf_line_numbers');
    settings.wrap = checked('cf_wrap');
    settings.collapseLong = checked('cf_collapse_long');
    settings.collapseLines = clampCollapseLines(value('cf_collapse_lines'));
    settings.autoPreview = checked('cf_auto_preview');
    settings.previewOpen = checked('cf_preview_open');
    settings.renderLanguages = value('cf_render_languages').trim();
    settings.theme = value('cf_theme') || 'auto';
    settings.sandbox = value('cf_sandbox') || 'standard';
    settings.customCss = value('cf_custom_css');
}

function persistSettings() {
    extension_settings[MODULE_NAME] = settings;
    saveSettingsDebounced();
}

function refreshEverything() {
    applyTheme();
    applyCustomCss();
    rebuildAll();
}

function bindSettingsUi() {
    const ids = [
        'cf_enabled',
        'cf_highlight',
        'cf_autodetect',
        'cf_line_numbers',
        'cf_wrap',
        'cf_collapse_long',
        'cf_auto_preview',
        'cf_preview_open',
        'cf_render_languages',
        'cf_theme',
        'cf_sandbox',
        'cf_custom_css',
    ];

    for (const id of ids) {
        const element = settingsElement(id);
        if (!element || element.dataset.cfBound === '1') continue;
        element.dataset.cfBound = '1';
        element.addEventListener('change', () => {
            readSettingsFromUi();
            const normalized = clampCollapseLines(settings.collapseLines);
            settings.collapseLines = normalized;
            const numberInput = settingsElement('cf_collapse_lines');
            if (numberInput) numberInput.value = normalized;
            persistSettings();
            refreshEverything();
        });
    }

    const collapseInput = settingsElement('cf_collapse_lines');
    if (collapseInput && collapseInput.dataset.cfBound !== '1') {
        collapseInput.dataset.cfBound = '1';
        collapseInput.addEventListener('change', () => {
            readSettingsFromUi();
            settings.collapseLines = clampCollapseLines(settings.collapseLines);
            collapseInput.value = settings.collapseLines;
            persistSettings();
            refreshEverything();
        });
    }

    const rescanButton = settingsElement('cf_rescan');
    if (rescanButton && rescanButton.dataset.cfBound !== '1') {
        rescanButton.dataset.cfBound = '1';
        rescanButton.addEventListener('click', () => {
            if (!settings.enabled) {
                flashButton(rescanButton, '请先启用扩展', 1600);
                return;
            }
            refreshEverything();
            flashButton(rescanButton, '已重新扫描');
        });
    }

    const resetButton = settingsElement('cf_reset');
    if (resetButton && resetButton.dataset.cfBound !== '1') {
        resetButton.dataset.cfBound = '1';
        resetButton.addEventListener('click', () => {
            settings = { ...DEFAULT_SETTINGS };
            persistSettings();
            syncSettingsUi();
            refreshEverything();
            flashButton(resetButton, '已恢复默认');
        });
    }
}

function mountSettings() {
    if (document.getElementById('cf_settings')) {
        bindSettingsUi();
        return;
    }

    const host = document.getElementById('extensions_settings2') || document.getElementById('extensions_settings');
    if (!host) {
        window.setTimeout(mountSettings, 500);
        return;
    }

    const container = document.createElement('div');
    container.className = 'cf-settings-host';
    container.innerHTML = getSettingsHtml();
    host.appendChild(container);
    bindSettingsUi();
    syncSettingsUi();
}

function initSettings() {
    const stored = extension_settings[MODULE_NAME];
    settings = { ...DEFAULT_SETTINGS, ...(stored && typeof stored === 'object' ? stored : {}) };
    settings.collapseLines = clampCollapseLines(settings.collapseLines);
    settings.theme = ['auto', 'dark', 'light', 'neon'].includes(settings.theme) ? settings.theme : 'auto';
    settings.sandbox = ['standard', 'free'].includes(settings.sandbox) ? settings.sandbox : 'standard';
    if (typeof settings.customCss !== 'string') settings.customCss = '';
    if (typeof settings.renderLanguages !== 'string') settings.renderLanguages = DEFAULT_SETTINGS.renderLanguages;
    extension_settings[MODULE_NAME] = settings;

    mountSettings();
    applyTheme();
    applyCustomCss();
}

function onDocumentClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest('.cf-settings-host') || target.closest('.cf-modal')) return;

    const actionElement = target.closest('[data-cf-action]');
    if (actionElement) {
        const wrapper = actionElement.closest('.cf-code');
        const state = wrapper?._cfState;
        if (!state) return;

        event.preventDefault();
        event.stopPropagation();

        const action = actionElement.getAttribute('data-cf-action');
        if (action === 'copy') {
            copyText(state.raw, actionElement);
        } else if (action === 'download') {
            downloadStateCode(actionElement, state);
        } else if (action === 'wrap') {
            state.wrap = !state.wrap;
            updateBlockUi(wrapper, state);
        } else if (action === 'fold') {
            if (state.lineCount > settings.collapseLines) {
                state.collapsed = !state.collapsed;
            } else {
                state.collapsed = false;
            }
            updateBlockUi(wrapper, state);
        } else if (action === 'format') {
            formatJson(actionElement, state);
        } else if (action === 'preview') {
            if (!state.preview) createPreview(wrapper, state, false);
            if (state.preview) {
                const willOpen = !state.preview.open;
                setPreviewOpen(wrapper, state, willOpen, { scroll: willOpen });
            }
        }
        return;
    }

    const previewToggle = target.closest('.cf-artifact-toggle');
    if (previewToggle) {
        const wrapper = previewToggle.closest('.cf-code');
        const state = wrapper?._cfState;
        if (!state?.preview) return;

        event.preventDefault();
        event.stopPropagation();
        setPreviewOpen(wrapper, state, !state.preview.open, { scroll: !state.preview.open });
    }
}

function init() {
    initSettings();

    const startup = async () => {
        try {
            await loadHighlighter();
        } catch (error) {
            console.warn(`[${MODULE_NAME}] Highlighter unavailable; code blocks will stay plain.`, error);
        }

        registerLifecycleEvents();
        window.addEventListener('message', onWindowMessage);
        observeChat();
        if (document.querySelector('#chat .cf-code')) {
            // A settings change before the highlighter finished loading may have
            // already rendered a few blocks; reprocess them now that it is ready.
            rebuildAll();
        } else {
            scheduleScan(60);
        }
    };

    startup();
}

document.addEventListener('click', onDocumentClick, true);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
    init();
}

// Keep a small debug handle for users who want to experiment from the console.
globalThis.CodeForge = Object.freeze({
    version: VERSION,
    settingsKey: MODULE_NAME,
    rescan: () => rebuildAll(),
});
