import test from 'node:test';
import assert from 'node:assert/strict';
import {PermissionsBitField,PermissionFlagsBits as P} from 'discord.js';
import {isMessageFilterExempt} from '../bot/src/handlers/automod/exemptions.js';
import {inspectMessage} from '../bot/src/handlers/automod/message-filter.js';
import {inspectBurst} from '../bot/src/handlers/automod/spam-filter.js';
import {createChatPacks,validatePack} from '../bot/src/services/chat-packs.js';
import {createRegistry} from '../bot/src/registry.js';
import {resolvePrefix} from '../bot/src/handlers/routing/prefix-router.js';
import {COMMAND_CATALOG} from '../shared/src/command-catalog.js';
import {commandEntries} from '../bot/src/commands/index.js';
const settings={modules:{automod:true,moderation:true},commands:{},automod:{enabled:true,blockedWords:[],blockLinks:true,exemptRoleIds:[],exemptChannelIds:[]}};
function message(perms=[],id='member',roles=[]) {return {guild:{ownerId:'owner'},guildId:'guild',author:{id,bot:false},channelId:'channel',content:'https://example.com',member:{permissions:new PermissionsBitField(perms),roles:{cache:new Map(roles.map(x=>[x,{}]))}},mentions:{users:new Map(),roles:new Map()}};}
for(const [label,perms,id] of [['owner',[],'owner'],['admin',[P.Administrator]],['moderator',[P.ModerateMembers]],['manage server',[P.ManageGuild]],['manage messages',[P.ManageMessages]],['kick',[P.KickMembers]],['ban',[P.BanMembers]]]) {
 test(`${label} bypasses both message filter paths`,async()=>{
  const m=message(perms,id);assert.equal(isMessageFilterExempt(m,settings),true);
  assert.equal(await inspectMessage(m,settings),false);
  assert.equal(await inspectBurst(m,settings,{query(){throw Error('Staff should not reach spam DB');}}),false);
 });
}
test('ordinary members and role names do not grant exemptions; configured role IDs do',()=>{
 assert.equal(isMessageFilterExempt(message([P.ManageRoles]),settings),false);
 assert.equal(isMessageFilterExempt(message([],'member',['Moderator']),settings),false);
 assert.equal(isMessageFilterExempt(message([],'member',['trusted']),{...settings,automod:{...settings.automod,exemptRoleIds:['trusted']}}),true);
});
test('ordinary member links are still removed',async()=>{
 const m=message();let deleted=0;m.delete=async()=>deleted++;m.channel={send:async()=>null};
 assert.equal(await inspectMessage(m,settings),true);assert.equal(deleted,1);
});
test('chat pack bounds are checked independently of slash options',()=>{
 for(const args of [{text:''},{text:'x'.repeat(501)},{text:'x',count:6},{text:'x',count:0},{text:'x',interval:4},{text:'x',interval:31}])assert.throws(()=>validatePack(args));
 assert.deepEqual(validatePack({text:' hello '}),{text:'hello',count:3,interval:5});
});
function fixture(options={}) {
 const sent=[],replies=[],edits=[],audits=[],ticks=[];let permitted=true,dbOk=true,sendOk=true;
 const member={id:'staff'},bot={id:'bot'};
 const i={guildId:'g',channelId:'c',user:{id:'staff'},guild:{members:{fetch:async()=>member,fetchMe:async()=>bot}},channel:{isTextBased:()=>true,isThread:()=>false,permissionsFor:m=>new PermissionsBitField(m===member&&!permitted?[]:[P.ManageMessages,P.SendMessages,P.ViewChannel]),send:async payload=>{if(!sendOk)throw Error('Discord send failed');sent.push(payload);}},options:{getString:k=>({action:'start',text:'Notice @everyone <@123>',...options})[k]??null,getInteger:k=>({count:3,interval:5,...options})[k]??null},deferReply:async()=>{},reply:async p=>replies.push(p),editReply:async p=>edits.push(p)};
 const services={database:{pool:{query:async(...args)=>{if(!dbOk)throw Error('DB unavailable');audits.push(args);return {rows:[]};}}},settingsCache:{get:async()=>settings}};
 const packs=createChatPacks(services,{wait:(ms,_value,{signal})=>new Promise((resolve,reject)=>{const abort=()=>reject(Error('aborted'));signal.addEventListener('abort',abort,{once:true});ticks.push(()=>{signal.removeEventListener('abort',abort);resolve();});}),now:()=>1000});
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 return {i,packs,sent,replies,edits,audits,ticks,flush,deny:()=>permitted=false,failDb:()=>dbOk=false,failSend:()=>sendOk=false};
}
test('pack sends bounded messages without pings, completes and enforces cooldown',async()=>{
 const f=fixture();await f.packs.execute(f.i);
 assert.equal(f.sent.length,0);assert.match(f.replies[0].components[0].components[0].custom_id,/^prix:chatpack:stop:/);
 for(let n=0;n<3;n++){f.ticks.shift()();await f.flush();}
 assert.equal(f.sent.length,3);assert.deepEqual(f.sent[0].allowedMentions.parse,[]);
 assert.match(f.edits[0].content,/Complete. 3\/3/);
 await assert.rejects(f.packs.execute(f.i),/60 seconds/);await f.packs.close();
});
test('one pack per guild; Stop button cancels it before delivery',async()=>{
 const f=fixture();await f.packs.execute(f.i);
 await assert.rejects(f.packs.execute(f.i),/already active/);
 await f.packs.handleButton({...f.i,customId:f.replies[0].components[0].components[0].custom_id});await f.flush();
 assert.equal(f.sent.length,0);assert.match(f.edits[0].content,/Stopped/);await f.packs.close();
});
test('nonstaff cannot start or stop a pack',async()=>{
 const f=fixture();f.deny();await assert.rejects(f.packs.execute(f.i),/Manage Messages/);
 await assert.rejects(f.packs.handleButton({...f.i,customId:'prix:chatpack:stop:x'}),/Manage Messages/);
 assert.equal(f.sent.length,0);await f.packs.close();
});
test('role revocation and Discord delivery failure stop remaining posts',async()=>{
 for(const failure of ['deny','failSend']) {const f=fixture();await f.packs.execute(f.i);f[failure]();f.ticks.shift()();await f.flush();assert.equal(f.sent.length,0);assert.match(f.edits[0].content,/Stopped/);await f.packs.close();}
});
test('audit failure prevents delivery; shutdown cancels pending jobs',async()=>{
 const f=fixture();f.failDb();await assert.rejects(f.packs.execute(f.i),/DB unavailable/);assert.equal(f.sent.length,0);await f.packs.close();
 const g=fixture();await g.packs.execute(g.i);await g.packs.close();assert.equal(g.sent.length,0);assert.match(g.edits[0].content,/Stopped/);
});
test('new command is in catalog, prefix aliases and valid slash registry',()=>{
 assert.equal(resolvePrefix('chatpack text:"Notice"').definition.id,'moderation.chatpack');
 assert.equal(resolvePrefix('chatpacker action:stop').definition.id,'moderation.chatpack');
 const roots=createRegistry().json(),options=roots.find(r=>r.name==='moderation').options;
 assert.ok(options.find(o=>o.name==='chatpack'));assert.ok(options.length<=25);
 for(const cmd of COMMAND_CATALOG) assert.ok(commandEntries.some(entry=>entry.id===cmd.id));
 assert.equal(new Set(commandEntries.map(c=>c.root+":"+c.subcommand)).size,commandEntries.length);
});
