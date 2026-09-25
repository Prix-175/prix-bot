try {
  const url = new URL(window.PRIX_DASHBOARD_URL);
  if (url.protocol === 'https:' && !url.username && !url.password && !url.hostname.includes('your-actual')) {
    const button=document.getElementById('dashboard');button.href=url.origin;button.hidden=false;
    document.getElementById('notice').textContent='Discord sign-in and server management open on the secure Prix dashboard.';
  }
} catch { /* Show the setup notice until the owner enters a valid URL. */ }
