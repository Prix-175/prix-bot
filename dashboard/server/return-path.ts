/* return path: dashboard ke server-side checks aur helpers. */
export function safeReturnPath(value: unknown) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || /[\r\n]/.test(value)) return '/servers';
  const u = new URL(value, 'https://prix.invalid');
  return u.origin === 'https://prix.invalid' && ['/servers', '/setup', '/dashboard', '/owner', '/contact', '/owner/email'].includes(u.pathname) ? u.pathname + u.search : '/servers';
}
