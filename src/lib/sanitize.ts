/**
 * A few texts may contain simple markup (<u>, <a>, <b>…), e.g. the consent sentence.
 * They are edited in the admin panel, so everything is escaped and only these tags come back.
 */
const ALLOWED = new Set(["u", "b", "strong", "em", "i", "br"]);

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function safeHref(href: string) {
  const h = href.trim();
  return /^(https?:\/\/|\/|#|mailto:|tel:)/i.test(h) ? h : "#";
}

export function sanitizeInline(input: string, opts: { linkHref?: string; newTab?: boolean } = {}): string {
  let out = escapeHtml(input);
  out = out.replace(/&lt;(\/?)([a-z]+)\s*\/?&gt;/gi, (m, slash: string, tag: string) =>
    ALLOWED.has(tag.toLowerCase()) ? `<${slash}${tag.toLowerCase()}>` : m,
  );
  out = out.replace(/&lt;a\s+href=&quot;([^&]*)&quot;\s*&gt;/gi, (_m, href: string) => {
    const target = opts.linkHref ?? safeHref(href);
    return `<a href="${escapeHtml(target)}"${opts.newTab ? ' target="_blank" rel="noopener"' : ""}>`;
  });
  out = out.replace(/&lt;\/a&gt;/gi, "</a>");
  return out;
}
