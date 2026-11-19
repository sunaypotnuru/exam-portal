import { studentApi } from './api';
import * as Babel from '@babel/standalone';
import reactBundleText from '../../public/vendor/react-bundle.min.js?raw';

/**
 * Transpile JSX/React code using Babel standalone (classic runtime: React.createElement).
 */
export function transpileJsx(code) {
  if (!code) return '';
  try {
    const res = Babel.transform(code, {
      presets: [
        ['react', { runtime: 'classic' }],
      ],
    });
    return res.code || '';
  } catch (err) {
    console.warn('[Babel Transpile Error]', err);
    throw err;
  }
}

export const isHtmlFile = (p) => {
  const ext = (p || '').split('.').pop().toLowerCase();
  return ext === 'html' || ext === 'htm';
};

export const isReactFile = (p) => {
  const ext = (p || '').split('.').pop().toLowerCase();
  return ext === 'jsx' || ext === 'tsx';
};

export const isPreviewable = (p) => isHtmlFile(p) || isReactFile(p);

/**
 * Inline workspace CSS/JS, resolve relative workspace images, transpile React/JSX,
 * and inject strict Content-Security-Policy into student preview documents.
 */
export function bundle(content, files = {}, theme = 'light', targetFile = 'index.html') {
  if (!content && !targetFile) return '';
  const resolve = (p) => (p || '').replace(/^(\.\/|\/)/, '');
  const isDark = theme === 'dark';
  const defaultBg = isDark ? '#131421' : '#ffffff';
  const defaultColor = isDark ? '#e2e8f0' : '#0f172a';

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const cspMeta = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data: blob: ${origin}; font-src 'self' data:; connect-src 'none'; form-action 'none'; frame-src 'none'; object-src 'none'; media-src 'none'; base-uri 'none'; manifest-src 'none'; worker-src 'none';">`;

  const themeBaseStyle = `<style data-uai-theme="base">
  :root { color-scheme: ${isDark ? 'dark' : 'light'}; }
  body {
    background-color: ${defaultBg};
    color: ${defaultColor};
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    margin: 0;
    padding: 12px;
  }
</style>`;

  const iframeHardeningScript = `<script data-uai-proctor="iframe-lockdown">
(function() {
  window.addEventListener('contextmenu', function(e) { e.preventDefault(); e.stopPropagation(); }, true);
  window.addEventListener('keydown', function(e) {
    var k = (e.key || '').toLowerCase();
    if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && (k === 'i' || k === 'j' || k === 'c' || k === 'k')) || (e.ctrlKey && k === 'u') || (e.shiftKey && e.key === 'Escape')) {
      e.preventDefault(); e.stopPropagation();
    }
  }, true);
  window.addEventListener('dragover', function(e) { e.preventDefault(); }, true);
  window.addEventListener('drop', function(e) { e.preventDefault(); e.stopPropagation(); }, true);
})();
</script>`;

  const reactRuntimeScript = `<script data-uai-react="runtime">
${reactBundleText}
</script>`;

  // CASE 1: Standalone React Component file (.jsx, .tsx)
  if (isReactFile(targetFile) || (!isHtmlFile(targetFile) && /import\s+React|function\s+[A-Z]|const\s+[A-Z].*=>|<[A-Z]/.test(content || ''))) {
    // 1. Collect all CSS in workspace
    let inlinedCss = '';
    Object.entries(files).forEach(([fpath, fcontent]) => {
      if (fpath.endsWith('.css') && typeof fcontent === 'string') {
        inlinedCss += `\n/* === ${fpath} === */\n${fcontent}\n`;
      }
    });

    // 2. Transpile component JSX
    let transpiled = '';
    let transpileError = null;
    try {
      // Remove ES module imports from student code so it runs in browser context
      let cleanedCode = (content || '')
        .replace(/import\s+(?:React,\s*)?\{[^}]*\}\s+from\s+['"][^'"]+['"];?/g, '')
        .replace(/import\s+React\s+from\s+['"][^'"]+['"];?/g, '')
        .replace(/import\s+['"][^'"]+\.css['"];?/g, '')
        .replace(/export\s+default\s+/g, 'var App = ');

      transpiled = transpileJsx(cleanedCode);
    } catch (err) {
      transpileError = err;
    }

    if (transpileError) {
      return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  ${cspMeta}
  ${themeBaseStyle}
  ${iframeHardeningScript}
</head>
<body>
  <div style="margin: 20px; padding: 20px; border-radius: 8px; border: 1px solid #ef4444; background: ${isDark ? '#1e1b2e' : '#fef2f2'}; color: #ef4444; font-family: monospace;">
    <h3 style="margin-top:0; display:flex; align-items:center; gap:8px;">⚠️ React JSX Compilation Error</h3>
    <pre style="white-space: pre-wrap; font-size: 13px; line-height: 1.5; color: ${isDark ? '#fca5a5' : '#b91c1c'};">${transpileError.message}</pre>
    <p style="font-size: 11px; margin-bottom: 0; color: #94a3b8;">Fix the syntax error in ${targetFile} and the preview will update automatically.</p>
  </div>
</body>
</html>`;
    }

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${cspMeta}
  ${themeBaseStyle}
  ${inlinedCss ? `<style data-source="workspace-css">${inlinedCss}</style>` : ''}
  ${reactRuntimeScript}
  ${iframeHardeningScript}
</head>
<body>
  <div id="root"></div>
  <script data-source="${targetFile}">
  try {
    ${transpiled}
    var ComponentToMount = typeof App !== 'undefined' ? App : null;
    if (!ComponentToMount) {
      var candidates = Object.keys(window).filter(function(k) { return /^[A-Z]/.test(k) && typeof window[k] === 'function'; });
      if (candidates.length > 0) ComponentToMount = window[candidates[candidates.length - 1]];
    }
    if (ComponentToMount) {
      var rootEl = document.getElementById('root');
      var root = ReactDOM.createRoot(rootEl);
      root.render(React.createElement(ComponentToMount));
    } else {
      document.getElementById('root').innerHTML = '<div style="padding:24px;font-family:sans-serif;color:#94a3b8;">' +
        '<h4>No React component exported</h4>' +
        '<p>Please declare a component named <code>App</code> (e.g. <code>function App() { ... }</code>) or use <code>export default function App()</code>.</p>' +
        '</div>';
    }
  } catch (err) {
    document.getElementById('root').innerHTML = '<div style="margin:16px;padding:16px;border-radius:6px;background:${isDark ? '#271924' : '#fee2e2'};border:1px solid #ef4444;color:#ef4444;font-family:monospace;">' +
      '<h4 style="margin-top:0;">Runtime Error in Component</h4>' +
      '<pre style="white-space:pre-wrap;font-size:12px;">' + (err.stack || err.message) + '</pre>' +
      '</div>';
  }
  </script>
</body>
</html>`;
  }

  // CASE 2: HTML Project document (index.html, etc.)
  let out = content || '';

  // 1. Bundle CSS
  out = out.replace(/<link[^>]+href=["']([^"':]+\.css)["'][^>]*>/gi, (m, href) => {
    const key = resolve(href);
    const inlined = files && (files[key] !== undefined ? files[key] : files[href]);
    return inlined !== undefined ? `<style data-source="${key}">\n${inlined}\n</style>` : m;
  });

  // 2. Bundle external JS / JSX referenced via <script src="...">
  out = out.replace(/<script([^>]*)src=["']([^"':]+(?:\.js|\.jsx|\.tsx))["']([^>]*)>\s*<\/script>/gi, (m, a, src, b) => {
    const key = resolve(src);
    let inlined = files && (files[key] !== undefined ? files[key] : files[src]);
    if (inlined === undefined) return m;

    if (key.endsWith('.jsx') || key.endsWith('.tsx')) {
      try {
        let cleaned = inlined
          .replace(/import\s+(?:React,\s*)?\{[^}]*\}\s+from\s+['"][^'"]+['"];?/g, '')
          .replace(/import\s+React\s+from\s+['"][^'"]+['"];?/g, '')
          .replace(/export\s+default\s+/g, 'var App = ');
        inlined = transpileJsx(cleaned);
      } catch (err) {
        inlined = `console.error("Babel transpile error in ${key}:", ${JSON.stringify(err.message)});`;
      }
    }
    return `<script${a}${b}>\n${inlined.replace(/<\/script>/gi, '<\\/script>')}\n</script>`;
  });

  // 3. Transpile inline <script type="text/babel"> or <script type="text/jsx">
  out = out.replace(/<script([^>]*)type=["']text\/(?:babel|jsx)["']([^>]*)>([\s\S]*?)<\/script>/gi, (m, a, b, code) => {
    try {
      const transpiled = transpileJsx(code);
      return `<script${a}type="text/javascript"${b}>\n${transpiled}\n</script>`;
    } catch (err) {
      return `<script${a}type="text/javascript"${b}>\nconsole.error("Babel transpile error:", ${JSON.stringify(err.message)});\n</script>`;
    }
  });

  // 4. Resolve relative workspace image artifacts (e.g. plot_1.png) to secure artifact URLs
  out = out.replace(/<img([^>]+)src=["']([^"':]+(?:\.png|\.jpg|\.jpeg|\.svg|\.gif|\.webp))["']([^>]*)>/gi, (m, a, src, b) => {
    const key = resolve(src);
    try {
      const url = studentApi.artifactUrl(key);
      return `<img${a}src="${url}"${b}>`;
    } catch {
      return m;
    }
  });

  // 5. Inject CSP, theme styles, React runtime, and proctoring lockdown
  const injectBlock = `\n  ${cspMeta}\n  ${themeBaseStyle}\n  ${reactRuntimeScript}\n  ${iframeHardeningScript}`;

  if (/<head[^>]*>/i.test(out)) {
    out = out.replace(/(<head[^>]*>)/i, `$1${injectBlock}`);
  } else if (/<html[^>]*>/i.test(out)) {
    out = out.replace(/(<html[^>]*>)/i, `$1\n<head>${injectBlock}\n</head>`);
  } else {
    out = `${injectBlock}\n${out}`;
  }

  return out;
}
