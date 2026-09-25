// Real database tests for reference stability, channel delivery and announcement permissions.
import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readdir,readFile} from 'node:fs/promises';
import {EventEmitter} from 'node:events';
import {PermissionsBitField,PermissionFlagsBits} from 'discord.js';
import {createRecord,findRecord,recordRef,withRecords} from '../bot/src/services/records.js';
import {communityCommands} from '../bot/src/handlers/shared/community-commands.js';
import {day7Commands} from '../bot/src/handlers/shared/panel-and-record-commands.js';
import {embedCommands,blankTemplate} from '../bot/src/handlers/embeds/editor.js';
import {startCommunityWorkers} from '../bot/src/services/workers/community.js';
import {scheduleTick} from '../bot/src/handlers/shared/scheduled-records.js';
import {prefixInteraction,resolvePrefix} from '../bot/src/handlers/routing/prefix-router.js';
import {mergeGuildSettings} from '../shared/src/settings.js';
import {COMMANDS_BY_ID} from '../shared/src/command-catalog.js';
import {DEFAULT_COMMERCIAL_CATALOG} from '../shared/src/commercial-catalog.js';
import {cleanRetiredCatalogEntries} from '../shared/src/catalog-compatibility.js';

test('Day21 keeps stable short refs and moves normal reminders and embeds into channels',async t=>{
 const db=new PGlite();await db.waitReady;
 const pool={async query(sql,args){const r=await db.query(sql,args);return {...r,rowCount:r.rows.length||r.affectedRows||0};},async connect(){return {...pool,release(){}};}};
 const migrations=(await readdir(new URL('../database/migrations/',import.meta.url))).sort();
 for(const name of migrations.filter(n=>!n.startsWith('018')))await db.exec(await readFile(new URL('../database/migrations/'+name,import.meta.url),'utf8'));
 const guildId='123456789012345678',owner='223456789012345678',other='323456789012345678';
 const legacy=await createRecord(pool,{guild:guildId,category:'reminders',owner,body:'Old private text',due:new Date(Date.now()-1000)});
 await pool.query("INSERT INTO guild_settings(guild_id,settings) VALUES($1,$2)",[guildId,JSON.stringify({commands:{'reminders.schedule-create':{enabled:false}}})]);
 const migration=await readFile(new URL('../database/migrations/018_day21_short_refs.sql',import.meta.url),'utf8');await db.exec(migration);
 let canSend=true,dms=0;const sent=[];const all=new PermissionsBitField(PermissionFlagsBits.Administrator);
 const member={id:owner,user:{id:owner,username:'Test user'},permissions:all,roles:{cache:new Map()},send:async()=>{dms++;}};
 const channel={id:'423456789012345678',guildId,isTextBased:()=>true,isThread:()=>false,permissionsFor:()=>({has:()=>canSend}),send:async payload=>{sent.push(payload);return {id:'523456789012345678'};}};
 const guild={id:guildId,name:'Test server',members:{me:{id:'623456789012345678'},fetch:async()=>member},channels:{fetch:async()=>channel}};
 const client=new EventEmitter();client.guilds={cache:new Map([[guildId,guild]])};
 const settings=mergeGuildSettings({prefix:'!'});
 const services={database:{pool},client,settingsCache:{get:async()=>settings},commercialCache:{get:async()=>DEFAULT_COMMERCIAL_CATALOG,allows:async()=>true}};
 function interaction(action,args={},permissions=all){return {guildId,guild,channelId:channel.id,channel,member,memberPermissions:permissions,user:member.user,options:{getSubcommand:()=>action,getString:n=>args[n]??null,getInteger:n=>args[n]??null,getBoolean:n=>args[n]??null,getChannel:n=>args[n]??null},deferReply:async()=>{},reply:async p=>p};}
 const reminder=(action,args={})=>communityCommands.find(c=>c.data.name==='reminders').execute({interaction:interaction(action,args),settings,services});
 const announcement=(action,args={},permissions=all)=>day7Commands.find(c=>c.data.name==='announcement').execute({interaction:interaction(action,args,permissions),settings,services});
 const worker=startCommunityWorkers(services,{schedule:false});
 try{
  await t.test('upgrade pauses old DM reminders and preserves old UUID and command switches',async()=>{
   const r=(await pool.query('SELECT * FROM community_records WHERE id=$1',[legacy.id])).rows[0];assert.equal(r.state,'paused');assert.equal(recordRef(r),'#1');assert.equal(r.body,'Old private text');
   assert.match((await reminder('list')).embeds[0].data.description,/#1/);
   const config=(await pool.query('SELECT settings FROM guild_settings WHERE guild_id=$1',[guildId])).rows[0].settings;
   assert.equal(config.commands['embeds.announcement-create'].enabled,false);assert.equal(config.commands['reminders.schedule-create'],undefined);
   await db.exec(migration);assert.equal((await findRecord(pool,guildId,'reminders','#1',owner)).id,legacy.id);
   const oldCatalog=structuredClone(DEFAULT_COMMERCIAL_CATALOG);oldCatalog.tiers[0].commandIds.push('reminders.schedule-create');assert.ok(cleanRetiredCatalogEntries(oldCatalog).tiers[0].commandIds.includes('embeds.announcement-create'));
  });
  await t.test('numbers survive deletion and restart, remain scoped and retain owner checks',async()=>{
   const a=await createRecord(pool,{guild:guildId,category:'notes',owner,title:'one'});const b=await createRecord(pool,{guild:guildId,category:'notes',owner,title:'two'});
   assert.equal(recordRef(a),'#1');assert.equal(recordRef(b),'#2');await pool.query('DELETE FROM community_records WHERE id=$1',[a.id]);
   const c=await createRecord(pool,{guild:guildId,category:'notes',owner,title:'three'});assert.equal(recordRef(c),'#3');await db.exec(migration);
   assert.equal((await findRecord(pool,guildId,'notes','2',owner)).id,b.id);assert.equal((await findRecord(pool,guildId,'notes',b.id,owner)).id,b.id);
   await assert.rejects(()=>findRecord(pool,guildId,'notes','#2',other),/not found/);
   await assert.rejects(()=>findRecord(pool,'923456789012345678','notes','#2',owner),/not found/);
  });
  await t.test('reminders save their channel, deliver once and never send DMs',async()=>{
   const reply=await reminder('add',{minutes:1,text:'Check homework'});assert.equal(reply.ephemeral,false);assert.match(reply.embeds[0].data.description,/#2/);
   let r=await findRecord(pool,guildId,'reminders','#2',owner);assert.equal(r.data.channelId,channel.id);
   await pool.query("UPDATE community_records SET due_at=NOW()-INTERVAL '1 second' WHERE id=$1",[r.id]);await worker.runOnce();await worker.runOnce();
   assert.equal(sent.length,1);assert.match(sent[0].content,/Check homework/);assert.deepEqual(sent[0].allowedMentions.users,[owner]);assert.equal(dms,0);
   assert.equal((await findRecord(pool,guildId,'reminders','#2',owner)).state,'delivered');
   await reminder('add',{minutes:1,text:'Cannot send'});r=await findRecord(pool,guildId,'reminders','#3',owner);await pool.query("UPDATE community_records SET due_at=NOW()-INTERVAL '1 second' WHERE id=$1",[r.id]);canSend=false;await worker.runOnce();canSend=true;
   assert.equal((await findRecord(pool,guildId,'reminders','#3',owner)).state,'failed');assert.equal(sent.length,1);assert.equal(dms,0);
  });
  await t.test('embed announcement sends and schedules the actual saved design, denying nonstaff and mentions',async()=>{
   const template={...blankTemplate(),title:'Server update',description:'Read the new rules',image:'https://example.com/banner.png',fields:[{name:'When',value:'Today',inline:false}],buttons:[{label:'Website',url:'https://example.com',action:'link',style:1,emoji:''}]};
   const embed=await createRecord(pool,{guild:guildId,category:'embeds',owner,title:template.title,data:{template,history:[]}});
   await announcement('send',{id:recordRef(embed),channel});assert.equal(sent.length,2);assert.equal(sent[1].embeds[0].title,'Server update');assert.equal(sent[1].components.length,1);assert.deepEqual(sent[1].allowedMentions.parse,[]);
   await assert.rejects(()=>announcement('send',{id:'#1',channel},new PermissionsBitField(0n)),/Manage Server/);
   await announcement('create',{name:'Scheduled update',text:'Fallback',channel,minutes:1,template:'#1'});
   let row=await findRecord(pool,guildId,'schedule','#1',owner);assert.equal(row.data.template.title,'Server update');
   await pool.query("UPDATE community_records SET due_at=NOW()-INTERVAL '1 second' WHERE id=$1",[row.id]);await scheduleTick(services);await scheduleTick(services);assert.equal(sent.length,3);assert.equal(sent[2].embeds[0].title,'Server update');assert.equal((await findRecord(pool,guildId,'schedule','#1',owner)).state,'delivered');
  });
  await t.test('prefix replies stay in channel; private notes require a private slash reply',async()=>{
   let replies=0;const msg={guildId,guild,member,channelId:channel.id,channel,author:{...member.user,send:async()=>{dms++;}},reply:async()=>{replies++;return {edit:async()=>{}};}};
   const resolved=resolvePrefix('reminders show #2',settings);const facade=await prefixInteraction(msg,resolved.definition,resolved.args);await facade.reply({content:'reminder'});assert.equal(replies,1);assert.equal(dms,0);
   await assert.rejects(()=>prefixInteraction(msg,COMMANDS_BY_ID['notes.list'],[]),/private reply/);
  });
 }finally{await worker.close();await db.close();}
});
