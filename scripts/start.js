// npm start chooses the cloud launcher only on Render. Local setup stays the same.
if(process.env.RENDER==='true')await import('./render-free.js');
else await import('../server.js');
