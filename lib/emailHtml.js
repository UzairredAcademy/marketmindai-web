function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Turns plain text into email-safe HTML paragraphs (inline styles, table layout).
export function emailFile(email, brandName) {
  const n = esc(brandName || 'Your brand');
  const paras = String(email.body || '')
    .split(/\n{2,}/)
    .filter((p) => p.trim())
    .map((p) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6">${esc(p).replace(/\n/g, '<br>')}</p>`)
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(email.subject)}</title></head><body style="margin:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#111827"><span style="display:none">${esc(email.preheader)}</span><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="600" style="max-width:600px;background:#ffffff;border-radius:8px"><tr><td style="padding:20px 32px;border-bottom:1px solid #e5e7eb;font-weight:700;font-size:18px">${n}</td></tr><tr><td style="padding:32px">${paras}</td></tr><tr><td style="padding:16px 32px;font-size:12px;color:#6b7280">You received this email from ${n}.</td></tr></table></td></tr></table></body></html>`;
}

export function bodyParagraphs(body) {
  return String(body || '')
    .split(/\n{2,}/)
    .filter((p) => p.trim());
}
