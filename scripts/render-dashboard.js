// Render runs the dashboard as a Node server. Local server.js is unchanged.
import { configureRenderDashboard } from '../shared/src/deployment/dashboard-env.js';
const mode = process.argv[2] ?? 'start';
if (!['build', 'start'].includes(mode)) throw new Error('Use build or start.');
process.env.PRIX_BUILD_TARGET = 'node';
if (mode === 'start') configureRenderDashboard(process.env);
process.argv[2] = mode;
await import('./dashboard.js');
