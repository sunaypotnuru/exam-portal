import { studentApi } from './api';

/**
 * Inline workspace CSS/JS, resolve relative workspace images, and inject
 * strict Content-Security-Policy into student preview HTML documents.
 * 
 * Guarantees:
 * - Full offline execution of multi-file HTML/CSS/JS student projects.
 * - Strict CSP blocking external outbound connections, fetch, form-actions, and child frames.
 * - Prevents parent frame / token exfiltration.
 */
export function bundle(html, files, theme = 'dark') {
  if (!html) return '';
  const resolve = (p) => (p || '').replace(/^(\.\/|\/)/, '');

  // 1. Bundle CSS
  let out = html.replace(/<link[^>]+href=["']([^"':]+\.css)["'][^>]*>/gi, (m, href) => {
    const key = resolve(href);
    const content = files && (files[key] !== undefined ? files[key] : files[href]);
    return content !== undefined ? `<style data-source="${key}">\n${content}\n</style>` : m;
  });

  // 2. Bundle JS
  out = out.replace(/<script([^>]*)src=["']([^"':]+\.js)["']([^>]*)>\s*<\/script>/gi, (m, a, src, b) => {
    const key = resolve(src);
    const content = files && (files[key] !== undefined ? files[key] : files[src]);
    return content !== undefined ? `<script${a}${b}>\n${content.replace(/<\/script>/gi, '<\\/script>')}\n</script>` : m;
  });

  // 3. Resolve relative workspace image artifacts (e.g. plot_1.png) to secure artifact URLs
  out = out.replace(/<img([^>]+)src=["']([^"':]+(?:\.png|\.jpg|\.jpeg|\.svg|\.gif|\.webp))["']([^>]*)>/gi, (m, a, src, b) => {
    const key = resolve(src);
    try {
      const url = studentApi.artifactUrl(key);
      return `<img${a}src="${url}"${b}>`;
    } catch {
      return m;
    }
  });

  // 4. Base theme styling to match the application color scheme when not overridden
  const isDark = theme === 'dark';
  const defaultBg = isDark ? '#0a0e17' : '#ffffff';
  const defaultColor = isDark ? '#e2e8f0' : '#0f172a';
  const themeBaseStyle = `<style data-uai-theme="base">
  :root { color-scheme: ${isDark ? 'dark' : 'light'}; }
  body {
    background-color: ${defaultBg};
    color: ${defaultColor};
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    margin: 0;
    padding: 8px;
  }
</style>`;

  // 5. Strict Content-Security-Policy to prevent token exfiltration, external network access, and parent frame tampering
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const cspMeta = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data: blob: ${origin}; font-src 'self' data:; connect-src 'none'; form-action 'none'; frame-src 'none'; object-src 'none'; media-src 'none'; base-uri 'none'; manifest-src 'none'; worker-src 'none';">`;
  
  // 6. Hardening script to disable contextmenu, DevTools shortcuts, Shift+Esc, and drag-and-drop inside the preview iframe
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

  const injectBlock = `\n  ${cspMeta}\n  ${themeBaseStyle}\n  ${iframeHardeningScript}`;

  if (/<head[^>]*>/i.test(out)) {
    out = out.replace(/(<head[^>]*>)/i, `$1${injectBlock}`);
  } else if (/<html[^>]*>/i.test(out)) {
    out = out.replace(/(<html[^>]*>)/i, `$1\n<head>${injectBlock}\n</head>`);
  } else {
    out = `${injectBlock}\n${out}`;
  }

  return out;
}
