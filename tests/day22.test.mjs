// Database-backed ticket controls and defensive security regression checks.
import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFile,readdir} from 'node:fs/promises';
import {EventEmitter} from 'node:events';
import {PermissionsBitField,PermissionFlagsBits as P,AuditLogEvent,ChannelType} from 'discord.js';
import {mergeGuildSettings} from '../shared/src/settings.js';
import {startServerSecurity} from '../bot/src/services/server-security.js';
import {securityCommand} from '../bot/src/handlers/automod/security.js';
import {setupTicket} from '../bot/src/handlers/tickets/setup.js';
import {ticketsCommand,openTicket} from '../bot/src/handlers/tickets/commands.js';
import {handleTicketControl} from '../bot/src/handlers/tickets/controls.js';
import {countEmojis,inspectMessage} from '../bot/src/handlers/automod/message-filter.js';
import {createRegistry} from '../bot/src/registry.js';
const gid='123456789012345678',owner='223456789012345678',bot='323456789012345678',actor='423456789012345678',opener='523456789012345678';
const all=new PermissionsBitField(P.Administrator),none=new PermissionsBitField(0n);
test('Day22 tickets and security use persisted state and enforce permissions',async t=>{
 const db=new PGlite();await db.waitReady;
 const pool={async query(sql,args){const r=await db.query(sql,args);return {...r,rowCount:r.rows.length||r.affectedRows||0};},async connect(){return {...pool,release(){}};}};
 for(const file of (await readdir(new URL('../database/migrations/',import.meta.url))).sort())await db.exec(await readFile(new URL('../database/migrations/'+file,import.meta.url),'utf8'));
 const settings=mergeGuildSettings({prefix:'!',tickets:{maxOpenPerUser:1,supportRoleIds:['support']}});settings.version=1;
 await pool.query('INSERT INTO guild_settings(guild_id,settings,version) VALUES($1,$2,$3)',[gid,JSON.stringify(settings),1]);
 const sent=[],removed=[],timeouts=[],members=new Map(),messages=new Map(),channels=new Map();let seq=700000000000000000n,created;
 const client=new EventEmitter();client.user={id:bot};
 const guild={id:gid,ownerId:owner,name:'Test server',roles:{everyone:{id:gid},cache:new Map([['support',{id:'support'}]])},members:{me:{id:bot,permissions:all},fetch:async id=>{if(!members.has(id))throw Error('not found');return members.get(id);}},channels:{cache:channels,fetch:async id=>channels.get(id),create:async options=>{created=options;const c=channel(String(++seq));channels.set(c.id,c);return c;}}};
 function channel(id){const c={id,guildId:gid,name:'ticket-test',type:ChannelType.GuildText,isTextBased:()=>true,isThread:()=>false,permissionsFor:()=>all,toString:()=>`<#${id}>`,permissionOverwrites:{edit:async()=>{}},setName:async()=>{},delete:async()=>{},messages:{fetch:async arg=>typeof arg==='string'?messages.get(arg):new Map([['m1',{id:'m1',content:'Support text',createdTimestamp:Date.now(),author:{tag:'member'},attachments:new Map()}]])},send:async payload=>{sent.push(payload);const m={id:String(++seq),author:{id:bot},edit:async p=>{m.payload=p;return m;},payload};messages.set(m.id,m);return m;}};return c;}
 const panelChannel=channel('623456789012345678');channels.set(panelChannel.id,panelChannel);
 const services={database:{pool},client,settingsCache:{get:async()=>settings,invalidate(){},publish:async()=>{}},config:{ENABLE_MEMBER_EVENTS:true},commercialCache:{allows:async()=>true},cooldowns:{consume:()=>({allowed:true})},registry:createRegistry()};
 function interaction(action,args={},id=owner,ch=panelChannel){const permissions=id===owner?all:none;const member={id,user:{id,username:'Test'},permissions,roles:{cache:new Map()}};return {id:'interaction',guildId:gid,guild,channel:ch,channelId:ch.id,user:member.user,member,memberPermissions:permissions,options:{getSubcommand:()=>action,getString:n=>args[n]??null,getInteger:n=>args[n]??null,getBoolean:n=>args[n]??null,getRole:n=>args[n]??null,getUser:n=>args[n]??null,getChannel:n=>args[n]??null},deferReply:async()=>{},reply:async p=>p,editReply:async p=>p};}
 let ticketChannel,ticket;
 const worker=startServerSecurity(services,{listen:false});
 try{
  await t.test('setup posts once, refreshes after restart, and denies nonmanagers',async()=>{
   await assert.rejects(()=>setupTicket({interaction:interaction('setup',{},opener),settings,services}),/Manage Server/);
   await setupTicket({interaction:interaction('setup'),settings,services});await setupTicket({interaction:interaction('setup'),settings,services});
   assert.equal(sent.length,1);const rows=(await pool.query("SELECT * FROM community_records WHERE category='ticketpanel'")).rows;assert.equal(rows.length,1);assert.equal(rows[0].data.quickSetup,true);assert.equal(rows[0].state,'active');assert.match(sent[0].components[0].toJSON().components[0].custom_id,/prix:day7:ticket:/);
   assert.equal(sent[0].components[0].toJSON().components[0].label,'Create ticket');
  });
  await t.test('ticket opening is private, bounded and has durable action buttons',async()=>{
   ticketChannel=await openTicket(interaction('open',{},opener),settings,services,'Need assistance');
   assert.deepEqual(created.permissionOverwrites[0],{id:gid,deny:[P.ViewChannel]});assert.ok(created.permissionOverwrites.some(o=>o.id===opener));assert.ok(created.permissionOverwrites.some(o=>o.id==='support'));
   ticket=(await pool.query('SELECT * FROM tickets')).rows[0];assert.ok(ticket.control_message_id);assert.deepEqual(sent.at(-1).components[0].toJSON().components.map(b=>b.label),['Claim','Close','Transcript','Reopen']);
   await assert.rejects(()=>openTicket(interaction('open',{},opener),settings,services,'Duplicate'),/maximum/);
  });
  await t.test('ticket buttons reject copied messages, outsiders and command switches; staff claims and opener closes',async()=>{
   const button=(action,id=owner)=>({...interaction(action,{},id,ticketChannel),customId:`prix:ticket:${ticket.id}:${action}`,message:{id:ticket.control_message_id}});
   const forged=button('close');forged.message.id='copied';await assert.rejects(()=>handleTicketControl(forged,services),/no longer active/);
   await assert.rejects(()=>handleTicketControl(button('claim',opener),services),/staff|Manage Channels/i);
   await assert.rejects(()=>handleTicketControl(button('close',actor),services),/opener or ticket staff/);
   settings.commands['tickets.claim']={enabled:false};await assert.rejects(()=>handleTicketControl(button('claim'),services),/OFF/);delete settings.commands['tickets.claim'];
   await handleTicketControl(button('claim'),services);assert.equal((await pool.query('SELECT claimed_by FROM tickets')).rows[0].claimed_by,owner);
   await handleTicketControl(button('close',opener),services);assert.equal((await pool.query('SELECT status FROM tickets')).rows[0].status,'CLOSED');
   await assert.rejects(()=>handleTicketControl(button('reopen',opener),services),/staff|Manage Channels/i);
   await handleTicketControl(button('reopen'),services);assert.equal((await pool.query('SELECT status FROM tickets')).rows[0].status,'OPEN');
  });
  await t.test('transcript permits the opener but denies unrelated members and respects server switch',async()=>{
   const run=id=>ticketsCommand.execute({interaction:interaction('transcript',{},id,ticketChannel),settings,services});
   await assert.rejects(()=>run(actor),/opener or ticket staff/);const response=await run(opener);assert.match(response.files[0].attachment.toString(),/Support text/);
   settings.tickets.transcriptEnabled=false;await assert.rejects(()=>run(opener),/disabled/);settings.tickets.transcriptEnabled=true;
  });
  const configure=(action,args,id=owner)=>securityCommand.execute({interaction:interaction(action,args,id),settings,services});
  await t.test('security containment settings are server-owner only',async()=>{
   await assert.rejects(()=>configure('anti-nuke',{enabled:true},actor),/server owner/);
   await configure('anti-nuke',{enabled:true,actions:3,seconds:10,action:'strip-roles'});
  });
  function role(id,bit,extra={}){return {id,permissions:new PermissionsBitField(bit),editable:true,managed:false,...extra};}
  members.set(actor,{id:actor,manageable:true,roles:{cache:new Map([['danger',role('danger',P.ManageChannels)],['normal',role('normal',0n)],['managed',role('managed',P.Administrator,{managed:true})]]),remove:async ids=>{removed.push(ids);}}});
  let eid=0;const audit=(id=actor,extra={})=>({id:String(++eid),executorId:id,action:AuditLogEvent.ChannelDelete,createdTimestamp:Date.now(),...extra});
  await t.test('anti-nuke ignores stale, unmonitored, owner and trusted events; deduplicates and contains only at threshold',async()=>{
   await worker.onAudit(audit(actor,{createdTimestamp:Date.now()-60000}),guild);await worker.onAudit(audit(actor,{action:AuditLogEvent.MessageDelete}),guild);await worker.onAudit(audit(owner),guild);
   await configure('trusted-add',{member:{id:actor}});await worker.onAudit(audit(),guild);await configure('trusted-remove',{member:{id:actor}});
   assert.equal((await pool.query('SELECT * FROM prix_security_events')).rows.length,0);
   const first=audit();await worker.onAudit(first,guild);await worker.onAudit(first,guild);await worker.onAudit(audit(),guild);assert.equal(removed.length,0);
   await worker.onAudit(audit(),guild);assert.deepEqual(removed,[['danger']]);await worker.onAudit(audit(),guild);assert.equal(removed.length,1);
   const restarted=startServerSecurity(services,{listen:false});await restarted.onAudit(audit(),guild);await restarted.close();assert.equal(removed.length,1);
   settings.modules.automod=false;await worker.onAudit(audit('unseen'),guild);settings.modules.automod=true;assert.equal((await pool.query("SELECT * FROM prix_security_events WHERE actor_id='unseen'")).rows.length,0);
  });
  await t.test('anti-raid thresholds only timeout recent human accounts; old accounts stay untouched',async()=>{
   await configure('anti-raid',{enabled:true,joins:3,seconds:10,action:'timeout','account-hours':24});
   for(let n=0;n<3;n++){const id='joiner'+n,m={id,guild,joinedTimestamp:Date.now(),moderatable:true,user:{bot:false,createdTimestamp:Date.now()-(n===2?72:1)*3600000},timeout:async ms=>timeouts.push({id,ms})};members.set(id,m);await worker.onJoin(m);if(n<2)assert.equal(timeouts.length,0);}
   assert.deepEqual(timeouts.map(t=>t.id).sort(),['joiner0','joiner1']);assert.ok(timeouts.every(t=>t.ms===600000));assert.equal((await pool.query("SELECT * FROM community_events WHERE action='security_alert'")).rows.length,2);
  });
 }finally{await worker.close();await db.close();}
});

test('emoji and link filters detect flooding without counting letters, skin modifiers or joiners twice',async()=>{
 assert.equal(countEmojis('Hello 123 #'),0);assert.equal(countEmojis('👨‍👩‍👧‍👦 🇮🇳 👍🏽 1️⃣ <:prix:123456>'),5);
 const settings=mergeGuildSettings({automod:{enabled:true,maxEmojis:2,blockLinks:true,blockedWords:['blocked-example']}});let deleted=0;
 const m={guild:{},guildId:gid,channelId:'channel',author:{id:opener},member:{permissions:none,roles:{cache:new Map()}},mentions:{users:new Map(),roles:new Map()},channel:{send:async()=>null},delete:async()=>{deleted++;}};
 assert.equal(await inspectMessage({...m,content:'🙂🙂'},settings),false);
 for(const content of ['🙂🙂🙂','visit example.com','https://example.test','blocked-example'])assert.equal(await inspectMessage({...m,content},settings),true);
 assert.equal(deleted,4);assert.equal(await inspectMessage({...m,member:{...m.member,permissions:all},content:'🙂🙂🙂'},settings),false);
 settings.automod.exemptChannelIds=['channel'];assert.equal(await inspectMessage({...m,content:'🙂🙂🙂'},settings),false);
});
