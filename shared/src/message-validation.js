/* message validation: bot aur dashboard dono me use hone wala common code. */
export function messageTemplateErrors(t) {
  const errors = [];
  if (!t || typeof t !== 'object' || Array.isArray(t)) return ['Use a template JSON object.'];
  const limits = {
    content: 1000,
    title: 256,
    description: 3500,
    author: 100,
    footer: 200
  };
  const urls = ['authorIcon', 'footerIcon', 'thumbnail', 'image', 'url'];
  const known = new Set(['enabled', 'timestamp', 'color', 'fields', 'buttons', ...Object.keys(limits), ...urls]);
  for (const k of Object.keys(t)) if (!known.has(k)) errors.push('Unsupported property: ' + k);
  for (const [k, max] of Object.entries(limits)) if (typeof t[k] !== 'string' || t[k].length > max) errors.push(`${k}: use text up to ${max} characters.`);
  for (const k of ['enabled', 'timestamp']) if (typeof t[k] !== 'boolean') errors.push(k + ': use true or false.');
  if (!/^#[0-9a-fA-F]{6}$/.test(t.color ?? '')) errors.push('color: use #RRGGBB.');
  const validUrl = v => {
    if (v === '') return true;
    try {
      const u = new URL(v);
      return u.protocol === 'https:' && !u.username && !u.password;
    } catch {
      return false;
    }
  };
  for (const k of urls) if (typeof t[k] !== 'string' || t[k].length > 2048 || !validUrl(t[k])) errors.push(k + ': use an HTTPS URL or empty text.');
  if (!Array.isArray(t.fields) || t.fields.length > 10) errors.push('Use at most 10 fields.');else for (const [f, i] of t.fields.map((x, i) => [x, i])) if (!f || typeof f.name !== 'string' || !f.name.trim() || f.name.length > 80 || typeof f.value !== 'string' || !f.value.trim() || f.value.length > 120 || typeof f.inline !== 'boolean' || Object.keys(f).some(k => !['name', 'value', 'inline'].includes(k))) errors.push('Field ' + (i + 1) + ': name (1–80), value (1–120), inline (boolean) required.');
  if (!Array.isArray(t.buttons) || t.buttons.length > 5) errors.push('Use at most 5 buttons.');else for (const [b, i] of t.buttons.map((x, i) => [x, i])) if (!b || typeof b.label !== 'string' || !b.label.trim() || b.label.length > 80 || typeof b.emoji !== 'string' || b.emoji.length > 20 || ![1, 2, 3, 4].includes(b.style) || !['link', 'help', 'ticket'].includes(b.action) || typeof b.url !== 'string' || b.url.length > 2048 || !validUrl(b.url) || b.action === 'link' && !b.url || Object.keys(b).some(k => !['label', 'emoji', 'style', 'action', 'url'].includes(k))) errors.push('Button ' + (i + 1) + ': check label, style, action and HTTPS link.');
  return errors;
}
