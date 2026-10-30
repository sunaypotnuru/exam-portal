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
export function bundle(html, files) {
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

  // 4. Strict Content-Security-Policy to prevent token exfiltration, external network access, and parent frame tampering
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const cspMeta = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data: blob: ${origin}; font-src 'self' data:; connect-src 'none'; form-action 'none'; frame-src 'none'; object-src 'none'; media-src 'none'; base-uri 'none'; manifest-src 'none'; worker-src 'none';">`;
  if (/<head[^>]*>/i.test(out)) {
    out = out.replace(/(<head[^>]*>)/i, `$1\n  ${cspMeta}`);
  } else if (/<html[^>]*>/i.test(out)) {
    out = out.replace(/(<html[^>]*>)/i, `$1\n<head>\n  ${cspMeta}\n</head>`);
  } else {
    out = `${cspMeta}\n${out}`;
  }

  return out;
}
