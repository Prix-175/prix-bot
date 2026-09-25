// Keep internal API addresses and credentials on the server, never in VITE_*.
export function configureRenderDashboard(env) {
  env.NODE_ENV = 'production';
  env.ENABLE_LOCAL_OWNER_ACCESS = 'false';
  env.ENABLE_CHECKOUT_SANDBOX = 'false';
  if (!env.PRIX_API_URL && env.PRIX_API_HOSTPORT) {
    if (!/^[a-zA-Z0-9.-]+:\d{1,5}$/.test(env.PRIX_API_HOSTPORT)) throw new Error('Invalid internal API host/port.');
    env.PRIX_API_URL = `http://${env.PRIX_API_HOSTPORT}`;
  }
  const origin = env.PUBLIC_WEBSITE_URL || (env.RENDER_EXTERNAL_HOSTNAME ? `https://${env.RENDER_EXTERNAL_HOSTNAME}` : '');
  let url;
  try { url = new URL(origin); } catch { throw new Error('Set PUBLIC_WEBSITE_URL to the HTTPS dashboard address.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error('PUBLIC_WEBSITE_URL must be an HTTPS origin without a path.');
  env.PUBLIC_WEBSITE_URL = url.origin;
  // Only our canonical host is trusted when Render forwards HTTPS requests.
  env.VINEXT_TRUSTED_HOSTS = url.host;
  env.DISCORD_REDIRECT_URI ||= `${url.origin}/api/auth/callback`;
  if (env.DISCORD_REDIRECT_URI !== `${url.origin}/api/auth/callback`) throw new Error('Discord redirect must match PUBLIC_WEBSITE_URL + /api/auth/callback.');
  for (const [key, min] of [['PRIX_DASHBOARD_API_KEY',32],['OWNER_SESSION_SECRET',32],['DISCORD_CLIENT_SECRET',20],['BOT_TOKEN',20]]) {
    if ((env[key]?.length ?? 0) < min || env[key].startsWith('replace-with-')) throw new Error(`Complete ${key} in Render Environment.`);
  }
  for (const key of ['CLIENT_ID','OWNER_USER_ID']) if (!/^\d{17,20}$/.test(env[key] ?? '')) throw new Error(`Complete ${key} in Render Environment.`);
  if (!env.PRIX_API_URL) throw new Error('Missing PRIX_API_HOSTPORT or PRIX_API_URL.');
  return env;
}
