/* Sirf public support/legal values deta hai; secrets ko include nahi karta. */
// This is an allowlist, not a serialization of process.env. Never add credentials.
const clean = value => typeof value === 'string' ? value.trim() : '';
const email = value => {
  const text = clean(value);
  return text.length <= 254 && /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(text) ? text : '';
};
export function publicOrigin(value) {
  try {
    const url = new URL(clean(value));
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.username || url.password || url.search || url.hash || url.pathname !== '/' || url.protocol !== 'https:' && !(local && url.protocol === 'http:')) return '';
    return url.origin;
  } catch {
    return '';
  }
}
export function publicRuntime(source = {}) {
  const discordId = clean(source.SUPPORT_DISCORD_USER_ID);
  const instagram = clean(source.SUPPORT_INSTAGRAM_USERNAME).replace(/^@/, '');
  const address = email(source.SUPPORT_EMAIL);
  const links = [];
  if (/^\d{17,20}$/.test(discordId)) links.push({
    id: 'discord',
    label: 'Discord',
    detail: 'Open the support profile',
    href: `https://discord.com/users/${discordId}`
  });
  if (/^[A-Za-z0-9_](?:[A-Za-z0-9_.]{0,28}[A-Za-z0-9_])?$/.test(instagram)) links.push({
    id: 'instagram',
    label: 'Instagram',
    detail: `@${instagram}`,
    href: `https://www.instagram.com/${instagram}/`
  });
  if (address) links.push({
    id: 'email',
    label: 'Email',
    detail: address,
    href: `mailto:${address}`
  });
  const date = clean(source.LEGAL_EFFECTIVE_DATE);
  return {
    beta: {
      enabled: source.PRIX_BETA_ENABLED !== 'false',
      version: clean(source.PRIX_BETA_VERSION).replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 40) || 'v3-day14'
    },
    contacts: links,
    websiteUrl: publicOrigin(source.PUBLIC_WEBSITE_URL),
    legal: {
      operator: clean(source.LEGAL_OPERATOR_NAME).slice(0, 160),
      email: email(source.LEGAL_CONTACT_EMAIL) || address,
      updated: /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) ? date : '2026-09-19'
    },
    // This build cannot accept money, irrespective of a browser or env flag.
    billing: {
      live: false
    }
  };
}
