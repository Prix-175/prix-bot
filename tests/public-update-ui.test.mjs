import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
import {DEFAULT_GUILD_SETTINGS} from '../shared/src/settings.js';
const root=fileURLToPath(new URL('../dashboard/',import.meta.url));
const vite=await createServer({configFile:false,appType:'custom',root,resolve:{alias:{'@':root}},server:{middlewareMode:true}});
after(()=>vite.close());
test('overview renders useful action buttons and no plan sales link',async()=>{
 const {ServerOverview}=await vite.ssrLoadModule('/components/prix/overview/server-overview.tsx');
 const html=renderToStaticMarkup(React.createElement(ServerOverview,{guildId:'123456789012345678',settings:DEFAULT_GUILD_SETTINGS,onOpen(){}}));
 for(const label of ['What would you like to manage?','Server protection','Ticket setup','Embed editor','All modules','Activity logs','Change prefix','View all logs','Contact support'])assert.ok(html.includes(label),label);
 assert.doesNotMatch(html,/href="\/plans"|View Prix plan|>online</); // Unknown must not be presented as live.
});
test('free public footer, legal index, privacy and features expose no refund or plan links',async()=>{
 const {PublicFooter}=await vite.ssrLoadModule('/components/prix/public-site.tsx');
 const {default:Legal}=await vite.ssrLoadModule('/components/prix/legal-center.tsx');
 const {default:Features}=await vite.ssrLoadModule('/app/features/page.tsx');
 for(const element of [React.createElement(PublicFooter),React.createElement(Legal),React.createElement(Legal,{policyId:'privacy'}),React.createElement(Legal,{policyId:'terms'}),React.createElement(Features)]){
  const html=renderToStaticMarkup(element);
  assert.doesNotMatch(html,/href="\/(refunds|plans)"|Refunds &amp; cancellation|Purchases and refunds|Compare saved plans/);
 }
});
