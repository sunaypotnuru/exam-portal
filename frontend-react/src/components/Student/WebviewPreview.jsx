import React, { useMemo, useState } from 'react';
import { Globe, RefreshCw, X } from 'lucide-react';

/** Inline workspace CSS/JS referenced by relative links so multi-file web exams preview correctly. */
function bundle(html, files) {
  if (!files) return html;
  const resolve = (p) => p.replace(/^(\.\/|\/)/, '');
  let out = html.replace(/<link[^>]+href=["']([^"':]+\.css)["'][^>]*>/gi, (m, href) => {
    const key = resolve(href);
    const content = files[key] !== undefined ? files[key] : files[href];
    return content !== undefined ? `<style>\n${content}\n</style>` : m;
  });
  out = out.replace(/<script([^>]*)src=["']([^"':]+\.js)["']([^>]*)>\s*<\/script>/gi, (m, a, src, b) => {
    const key = resolve(src);
    const content = files[key] !== undefined ? files[key] : files[src];
    return content !== undefined ? `<script${a}${b}>\n${content.replace(/<\/script>/gi, '<\\/script>')}\n</script>` : m;
  });
  return out;
}

export default function WebviewPreview({ htmlContent, files, onClose }) {
  const [key, setKey] = useState(0);
  const doc = useMemo(() => bundle(htmlContent || '', files), [htmlContent, files, key]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="preview">
      <div className="preview-head">
        <span><Globe size={14} color="#2563eb" /> LIVE PREVIEW (sandboxed)</span>
        <div>
          <button onClick={() => setKey((k) => k + 1)}><RefreshCw size={12} /> Refresh</button>
          <button onClick={onClose}><X size={14} /></button>
        </div>
      </div>
      <iframe key={key} title="HTML Preview" sandbox="allow-scripts allow-modals" srcDoc={doc || '<p style="font-family:sans-serif;color:#64748b;padding:20px">Your page will render here.</p>'} />
    </div>
  );
}
