/* prix dashboard ki screen aur buttons. Data save/read API routes ke through hota hai. */
"use client";
import {FREE_ACCESS_MODE} from "../../../shared/src/access-mode.js";

import {CopyCommandButton} from './copy-command-button';
import {ServerOverview} from './overview/server-overview';
import {useUnsavedGuard} from '@/lib/hooks/use-unsaved-guard';
import {Sheet,SheetContent,SheetTitle,SheetDescription} from '@/components/ui/sheet';
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BarChart3, Bell, BookOpen, Bot, Calendar, Check, ChevronDown, ChevronRight, Command, Copy, Crown, FileText, Gamepad2, Globe2, Hash, Info, KeyRound, Layers3, ListChecks, LockKeyhole, LogOut, MessageSquare, Palette, Radio, RefreshCw, Save, Search, Settings2, Shield, ShieldCheck, Sparkles, Tag, Ticket, UserRound, Users, Wrench, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { COMMAND_CATALOG, COMMAND_CATEGORIES } from "../../../shared/src/command-catalog.js";
import { AdvancedCommandEditor, CommunitySettings } from "./command-editor";
import { ActivityPanel } from "./activity-panel";
import { policyFor } from "../../../shared/src/command-policy.js";
import { COMMAND_OPTIONS } from "../../../shared/src/command-options.js";
import { tierAllowsCommand } from "../../../shared/src/commercial-catalog.js";
import { defaultGuildSettings, type GuildSettings, type ModuleKey, type CommandSettings } from "@/lib/prix-types";
import type { CommercialCatalog } from "@/lib/commercial-types";
import { requestJson, DashboardRequestError } from "@/lib/browser-request";
const icons: Record<string, typeof Wrench> = {
  utility: Wrench,
  information: Info,
  moderation: Shield,
  roles: Tag,
  tickets: Ticket,
  automod: ShieldCheck,
  fun: Gamepad2,
  games: Gamepad2,
  economy: BarChart3,
  levels: Zap,
  music: Radio,
  community: Users,
  welcome: Bell,
  logging: FileText,
  giveaways: Sparkles,
  image: Sparkles,
  social: MessageSquare,
  utilityplus: ListChecks,
  server: Globe2,
  profile: UserRound,
  reminders: Calendar,
  notes: BookOpen,
  polls: Check,
  tags: Hash
};
const captions: Record<string, string> = {
  utility: "Small tools. Everyday wins.",
  information: "Know your server.",
  moderation: "Give your team control.",
  roles: "Keep everyone in the right place.",
  tickets: "Support, without the chaos.",
  automod: "Set your community boundaries.",
  fun: "Bring the chat to life."
};
type Definition = (typeof COMMAND_CATALOG)[number];
type Option = {
  name: string;
  type: string;
  required: boolean;
  description: string;
  choices?: string[];
};
const options = COMMAND_OPTIONS as Record<string, Option[]>;
function Field({
  label,
  hint,
  children
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return <label className="prix-field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
function Toggle({
  label,
  hint,
  value,
  onChange
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return <div className="prix-toggle"><div><strong>{label}</strong>{hint && <p>{hint}</p>}</div><Switch aria-label={label} checked={value} onCheckedChange={onChange} /></div>;
}
function ListField({
  label,
  value,
  onChange,
  words = false
}: {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  words?: boolean;
}) {
  return <Field label={label} hint={words ? "One word or phrase per line." : "Comma-separated Discord IDs. Empty = no extra restriction."}><Textarea value={value.join(words ? "\n" : ", ")} rows={words ? 6 : 2} onChange={event => onChange(event.target.value.split(words ? /\n/ : /[,\n]/).map(v => v.trim()))} /></Field>;
}
function Section({
  title,
  children,
  description
}: {
  title: string;
  children: React.ReactNode;
  description?: string;
}) {
  return <section className="prix-section"><div className="prix-section-heading"><h2>{title}</h2>{description && <p>{description}</p>}</div><div className="prix-section-body">{children}</div></section>;
}
function Unlock() {
  return <main className="prix-unlock"><div className="prix-unlock-copy"><div className="prix-wordmark"><img src="/prix-logo.jpg" alt="" className="prix-logo" /> PRIX <span>CONTROL CENTER</span></div><h1>Your server.<br /><span>Your rules.</span></h1><p>Choose a server, open a category, and make Prix yours.</p><div className="prix-pills"><span>{COMMAND_CATEGORIES.length} categories</span><span>{COMMAND_CATALOG.length} commands</span></div></div><div className="prix-login"><Bot size={36} /><h2>Sign in to your server</h2><p>Use your Discord account. Server managers and explicitly delegated staff can change settings.</p><Button asChild><a href="/api/auth/login?next=/dashboard">Continue with Discord</a></Button><p className="prix-note">If Discord sign-in failed, check your redirect URL and try again.</p></div></main>;
}
export function PrixDashboard({
  guildId: initialGuildId
}: {
  guildId?: string;
}) {
  const [guildId, setGuildId] = useState(initialGuildId ?? "");
  const [isOwner, setIsOwner] = useState(false),
    [guilds, setGuilds] = useState<{
      id: string;
      name: string;
      manager: boolean;
    }[]>([]);
  const [auth, setAuth] = useState<"loading" | "locked" | "ready" | "error">("loading");
  const [settings, setSettings] = useState<GuildSettings>({
    ...structuredClone(defaultGuildSettings),
    guildId: guildId ?? ""
  });
  const [saved, setSaved] = useState("");
  const [catalog, setCatalog] = useState<CommercialCatalog | null>(null);
  const [category, setCategory] = useState<ModuleKey | null>(null),
    [view, setView] = useState<"overview" | "categories" | "identity" | "embeds" | "logs">("overview");
  const [categoriesOpen, setCategoriesOpen] = useState(true);
  const [categorySearch, setCategorySearch] = useState("");
  const [editing, setEditing] = useState<string | null>(null),
    [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  const dirty = !!saved && JSON.stringify(settings) !== saved;
  useUnsavedGuard(dirty);
  const [mobileOpen,setMobileOpen]=useState(false),[filter,setFilter]=useState('all'),[sort,setSort]=useState('name'),[commandPage,setCommandPage]=useState(0);
  const routeRef=useRef('');
  const loadSequence = useRef(0);
  function navigate(next:string,cat?:string){
    const v=['overview','categories','identity','embeds','logs'].includes(next)?next:'overview';
    setView(v as any);setCategory((cat??null) as ModuleKey|null);setSearch('');setEditing(null);setMobileOpen(false);
    const u=new URL(location.href);u.searchParams.set('view',v);if(guildId)u.searchParams.set('guild',guildId);if(cat)u.searchParams.set('category',cat);else u.searchParams.delete('category');
    history.pushState(null,'',u);routeRef.current=u.href;
  }
  useEffect(()=>{
    const read=()=>{
      const u=new URL(location.href),v=u.searchParams.get('view')??'overview',c=u.searchParams.get('category');
      setView((['overview','categories','identity','embeds','logs'].includes(v)?v:'overview') as any);
      setCategory(COMMAND_CATEGORIES.some(x=>x.id===c)?c as ModuleKey:null);
      const id=u.searchParams.get('guild');if(id&&/^\d{17,20}$/.test(id))setGuildId(id);
      setMobileOpen(false);routeRef.current=u.href;
    };
    if(!routeRef.current)read();const back=()=>{if(dirty&&!window.confirm('Discard unsaved changes and go back?')){history.pushState(null,'',routeRef.current);return;}if(dirty&&saved)setSettings(JSON.parse(saved));read();};
    window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back);
  },[dirty]);
  function switchGuild(id:string){
    if(saving||dirty&&!window.confirm('Discard unsaved changes and switch servers?'))return;
    loadSequence.current++;setGuildId(id);setSaved('');setCatalog(null);setMobileOpen(false);
    const u=new URL(location.href);u.searchParams.set('guild',id);history.pushState(null,'',u);routeRef.current=u.href;
    toast.success('Switched to '+(guilds.find(g=>g.id===id)?.name??'server'));
  }

  const [embedCommand, setEmbedCommand] = useState("utility.ping"),
    [embedCategory, setEmbedCategory] = useState<string>(COMMAND_CATEGORIES[0]?.id ?? "utility"),
    [stats, setStats] = useState<any>(null),
    [statsError,setStatsError]=useState(""),
    [userName, setUserName] = useState("");
  const load = useCallback(async () => {
    if (!guildId) return;
    const sequence = ++loadSequence.current;
    setLoading(true);
    setError("");
    try {
      const [data, plans] = await Promise.all([requestJson("/api/guild-settings/" + guildId), requestJson("/api/guild-catalog/" + guildId)]);
      if (sequence !== loadSequence.current) return;
      const normalized = {
        ...data,
        commands: data.commands ?? {}
      };
      setSettings(normalized);
      setSaved(JSON.stringify(normalized));
      setCatalog(plans);
    } catch (e) {
      if (sequence === loadSequence.current) setError((e as Error).message);
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }, [guildId]);
  const loadSession = useCallback(async () => {
    setAuth("loading");
    setError("");
    try {
      const session = await requestJson("/api/auth/session");
      setIsOwner(!!session.isOwner);
      setUserName(session.user?.username ?? '');
      if (!session.authenticated) {
        setAuth('locked');
        return;
      }
      const directory = await requestJson('/api/servers');
      const installed = directory.servers.filter((g: any) => g.installed === true);
      if (!installed.length && directory.servers.some((g: any) => g.installed === null)) throw new Error('Prix could not verify your server connections. Retry shortly.');
      setGuilds(installed);
      const requested = new URLSearchParams(location.search).get('guild');
      setGuildId(current => installed.some((g: any) => g.id === (requested || current)) ? requested || current : installed[0]?.id ?? '');
      setAuth('ready');
    } catch (e) {
      setError((e as Error).message);
      setAuth(e instanceof DashboardRequestError && e.status === 401 ? "locked" : "error");
    }
  }, []);
  useEffect(() => {
    void loadSession();
  }, [loadSession]);
  useEffect(() => {
    let active = true;
    setStats(null);setStatsError('');
    if (guildId && auth === 'ready') Promise.all([requestJson('/api/guild-overview/' + guildId), requestJson('/api/guild-resources/' + guildId)]).then(([m, r]) => {
      if (active) setStats({
        ...m,
        commands24h:m.usage.commands24h,
        ...r.guild
      });
    }).catch(e => {if(active)setStatsError(e.message);});
    return () => {
      active = false;
    };
  }, [guildId, auth]);
  useEffect(() => {
    if (auth === "ready") void load();
    return () => {
      loadSequence.current++;
    };
  }, [auth, load]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  async function save() {
    if (!guildId || settings.guildId !== guildId || !saved || loading || saving) return;
    setSaving(true);
    setError("");
    try {
      const payload = structuredClone(settings);
      const clean = (values: string[]) => [...new Set(values.map(value => value.trim()).filter(Boolean))];
      payload.dashboard.managerRoleIds = clean(payload.dashboard.managerRoleIds);
      payload.roles.managerRoleIds = clean(payload.roles.managerRoleIds);
      payload.tickets.supportRoleIds = clean(payload.tickets.supportRoleIds);
      payload.moderation.protectedRoleIds = clean(payload.moderation.protectedRoleIds);
      payload.automod.blockedWords = clean(payload.automod.blockedWords);
      payload.automod.exemptRoleIds = clean(payload.automod.exemptRoleIds);
      payload.automod.exemptChannelIds = clean(payload.automod.exemptChannelIds);
      for (const command of Object.values(payload.commands)) for (const key of ["aliases", "allowedRoleIds", "allowedChannelIds"] as const) if (command[key]) command[key] = clean(command[key]);
      const data = await requestJson("/api/guild-settings/" + guildId, {
        method: "PUT",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify(payload)
      });
      setSettings(data);
      setSaved(JSON.stringify(data));
      toast.success("Saved to Prix. Changes sync to the bot automatically.");
    } catch (e) {
      setError((e as Error).message);
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  function updateCommand(id: string, patch: Partial<CommandSettings>) {
    setSettings(current => ({
      ...current,
      commands: {
        ...current.commands,
        [id]: {
          ...current.commands[id],
          ...patch
        }
      }
    }));
  }
  function updateModule<K extends "tickets" | "roles" | "moderation" | "automod">(key: K, patch: Partial<GuildSettings[K]>) {
    setSettings(current => ({
      ...current,
      [key]: {
        ...current[key],
        ...patch
      }
    }));
  }
  function openCategory(id: ModuleKey) {
    navigate('categories',id);
    setCategoriesOpen(true);
  }
  const visibleCategories = useMemo(() => {
    const query = categorySearch.trim().toLowerCase();
    if (!query) return COMMAND_CATEGORIES;
    return COMMAND_CATEGORIES.filter(item => `${item.name} ${item.id} ${item.description}`.toLowerCase().includes(query));
  }, [categorySearch]);
  const filtered = useMemo(() => COMMAND_CATALOG.filter(command => {
    const override=settings.commands[command.id]??{},enabled=settings.modules[command.category as ModuleKey]&&override.enabled!==false;
    const permitted=!!catalog&&tierAllowsCommand(catalog,settings.plan,command.id);
    return (!category||command.category===category)&&(command.id+' '+command.summary+' '+command.usage+' '+(override.aliases??[]).join(' ')).toLowerCase().includes(search.toLowerCase())&&
      (filter==='all'||filter==='enabled'&&enabled||filter==='disabled'&&!enabled||filter==='available'&&permitted||filter==='locked'&&!permitted||filter==='configured'&&!!settings.commands[command.id]);
  }).sort((a,b)=>sort==='category'?a.category.localeCompare(b.category)||a.id.localeCompare(b.id):a.id.localeCompare(b.id)),[category,search,settings,catalog,filter,sort]);
  useEffect(()=>{setCommandPage(0);},[category,search,filter,sort]);
  const commandPages=Math.max(1,Math.ceil(filtered.length/20)),currentCommandPage=Math.min(commandPage,commandPages-1);

  const embedCommands = useMemo(() => COMMAND_CATALOG.filter(command => command.category === embedCategory), [embedCategory]);
  const selected = COMMAND_CATEGORIES.find(item => item.id === category);
  const allowed = (command: Definition) => !!catalog && tierAllowsCommand(catalog, settings.plan, command.id);
  const onCount = COMMAND_CATALOG.filter(command => settings.modules[command.category as ModuleKey] && settings.commands[command.id]?.enabled !== false).length;
  useEffect(() => {
    if (!embedCommands.some(command => command.id === embedCommand) && embedCommands[0]) setEmbedCommand(embedCommands[0].id);
  }, [embedCategory, embedCommand, embedCommands]);
  if (auth === "loading") return <main className="prix-loading"><RefreshCw className="animate-spin" /><p>Opening Prix…</p></main>;
  if (auth === "locked") return <><Unlock />{error && <p role="alert" className="prix-error">{error}</p>}</>;
  if (auth === "error") return <main className="prix-unlock"><div className="prix-login"><h1>Connection interrupted</h1><p role="alert" className="prix-error">{error}</p><Button onClick={() => void loadSession()}><RefreshCw />Retry connection</Button><Button asChild variant="outline"><a href="/api/auth/login?next=/dashboard">Sign in again</a></Button></div></main>;
  const sidebar = (    <div className="prix-sidebar-content">
      <Link href="/" className="prix-wordmark"><span className="prix-logo prix-logo-mark"><img src="/prix-logo.jpg" alt="Prix" /></span> PRIX <span>V3</span></Link>
      <div className="prix-server"><span className="prix-server-icon">P</span><div><b>Server workspace</b><select aria-label="Choose server" value={guildId} onChange={e => {
            switchGuild(e.target.value);
          }}><option value="">Choose a server</option>{guilds.map(g => <option value={g.id} key={g.id}>{g.name}{g.manager ? "" : " · delegated access required"}</option>)}</select></div></div>
      <p className="prix-nav-label">WORKSPACE</p>
      <button className={view==='overview'?'prix-nav active':'prix-nav'} onClick={()=>navigate('overview')}><Layers3/>Overview</button>
      <button className={view === "categories" && !category ? "prix-nav active" : "prix-nav"} onClick={() => {
        navigate('categories');
        setCategoriesOpen(true);
      }}><Layers3 />Modules<span>{COMMAND_CATEGORIES.length}</span></button>
      <button className={view === "identity" ? "prix-nav active" : "prix-nav"} onClick={() => navigate("identity")}><Palette />Bot appearance</button>
      {isOwner && <a className="prix-nav prix-owner-link" href="/owner"><Crown />{FREE_ACCESS_MODE ? "Owner settings" : "Plan Maker"}<ArrowUpRight /></a>}
      <button className={view === 'embeds' ? 'prix-nav active' : 'prix-nav'} onClick={() => navigate('embeds')}><Palette />Embed editor</button>
      <Link className="prix-nav" href="/docs">Setup guide</Link>
      <Link className="prix-nav" href="/commands"><Command />Commands & help</Link>
      <Link className="prix-nav" href="/servers"><Layers3 />My servers</Link>
      <button className="prix-nav prix-nav-section-toggle" aria-expanded={categoriesOpen} aria-controls="prix-category-drawer" onClick={() => setCategoriesOpen(value => !value)}><Layers3 /><span>COMMAND CATEGORIES</span><ChevronDown className={categoriesOpen ? "is-open" : ""} /></button>
      <div className="prix-category-filter"><Search size={14} /><Input aria-label="Search command categories" placeholder="Find a category…" value={categorySearch} onChange={event => setCategorySearch(event.target.value)} /></div>
      <div id="prix-category-drawer" role="region" aria-label="Command categories" className={"prix-category-drawer" + (categoriesOpen ? " open" : "")} aria-hidden={!categoriesOpen}>
        {visibleCategories.length ? visibleCategories.map(item => {
          const id = item.id as ModuleKey,
            Icon = icons[id] ?? Layers3;
          return <button key={id} className={category === id && view === "categories" ? "prix-nav active" : "prix-nav"} onClick={() => openCategory(id)}><Icon />{item.name}<span>{settings.modules[id] ? "ON" : "OFF"}</span></button>;
        }) : <p className="prix-category-empty">No category matches “{categorySearch}”.</p>}
      </div>
      <button className={view === 'logs' ? 'prix-nav active' : 'prix-nav'} onClick={() => navigate('logs')}><Shield />Logs</button>
      <div className="prix-sidebar-bottom"><div className="prix-owner-note"><ShieldCheck /><div><b>{userName || "Discord session"}</b><small>Server permissions verified</small></div></div><Button variant="ghost" onClick={async () => {
          if (dirty && !window.confirm("Discard unsaved changes and sign out?")) return;
          await requestJson("/api/auth/session", {
            method: "DELETE"
          });
          setAuth("locked");
          setSaved("");
        }}><LogOut />Sign out</Button></div>
    </div>);
  return <div className="prix-shell"><Toaster theme="dark" richColors />
    <aside className="prix-sidebar prix-desktop-sidebar">{sidebar}</aside>
    <Sheet open={mobileOpen} onOpenChange={setMobileOpen}><SheetContent side="left" className="prix-mobile-drawer"><SheetTitle className="sr-only">Server navigation</SheetTitle><SheetDescription className="sr-only">Choose a server and workspace section.</SheetDescription>{sidebar}</SheetContent></Sheet>

    <div className="prix-workspace">
      <header className="prix-topbar"><Button className="prix-mobile-menu" variant="outline" onClick={()=>setMobileOpen(true)} aria-label="Open server navigation">Menu</Button><div><span className="prix-breadcrumb">Workspace <ChevronRight />{view === "overview" ? "Overview" : view === "identity" ? "Appearance" : view === "logs" ? "Logs" : view === "embeds" ? "Embed editor" : selected && category ? selected.name : "Modules"}</span><small>{loading ? "Loading saved configuration…" : saved ? "Configuration loaded · v" + settings.version : "Configuration not loaded"}</small></div><div className="prix-topbar-actions"><details className="prix-notifications"><summary>Activity ({stats?.activity?.length??0})</summary><div>{stats?.activity?.length?stats.activity.map((e:any)=><p key={e.id}>{e.action.replaceAll('_',' ')}<small>{new Date(e.created_at).toLocaleString()}</small></p>):<p>No loaded activity.</p>}<button onClick={()=>navigate('logs')}>Open logs →</button></div></details><Button variant="outline" disabled={loading || saving} onClick={() => {
            if (!dirty || window.confirm("Discard unsaved changes and reload?")) void load();
          }}><RefreshCw className={loading ? "animate-spin" : ""} />Reload</Button><Button disabled={!dirty || saving || loading} onClick={save}>{saving ? <RefreshCw className="animate-spin" /> : <Save />}Save changes</Button></div></header>
      <main className="prix-main">
        {guildId && <div className="prix-server-banner"><div><h2>{guilds.find(g => g.id === guildId)?.name ?? 'Your server'}</h2><small>{stats ? `${stats.members ?? '—'} members · ${stats.online ?? '—'} online · ${stats.commands24h} commands in 24h` : statsError?'Server stats unavailable — open Overview and retry':'Loading server stats…'}</small></div><Link href="/servers">Switch server</Link></div>}
        {error && <div role="alert" className="prix-error">{error}</div>}
        {!guildId && <div className="prix-error">Choose a server from the sidebar. If you have no servers, create one in Discord or ask an administrator for dashboard access.</div>}
        <fieldset disabled={!saved || loading || saving} className="prix-editor-fieldset">
        {view === 'overview' ? <ServerOverview key={guildId+settings.version} guildId={guildId} settings={saved?JSON.parse(saved):settings} onOpen={navigate}/> : view === 'logs' ? <ActivityPanel guildId={guildId} /> : view === 'embeds' ? <>
          <div className="prix-page-heading"><div><p className="prix-eyebrow">RESPONSE DESIGN</p><h1>Embed editor</h1><p>Design a command response visually or edit its template JSON. Save changes to sync with Prix.</p></div></div>
          <Section title="Choose a command" description="Pick a module first, then select one command. This keeps a large catalog quick to scan."><div className="prix-command-picker"><div className="prix-picker-head"><div><span className="prix-eyebrow">COMMAND LIBRARY</span><strong>{embedCommands.length} commands in {COMMAND_CATEGORIES.find(item => item.id === embedCategory)?.name ?? "this module"}</strong></div><span className="prix-picker-live"><span />Live catalog</span></div><div className="prix-picker-categories">{COMMAND_CATEGORIES.map(item => {
                    const count = COMMAND_CATALOG.filter(command => command.category === item.id).length;
                    return <button type="button" key={item.id} className={embedCategory === item.id ? "active" : ""} onClick={() => setEmbedCategory(item.id)}><span>{item.name}</span><small>{count}</small></button>;
                  })}</div><label className="prix-picker-command"><span className="prix-picker-icon"><Command /></span><span><small>EDITING COMMAND</small><select aria-label="Command to design" value={embedCommand} onChange={e => setEmbedCommand(e.target.value)}>{embedCommands.map(cmd => <option key={cmd.id} value={cmd.id}>{cmd.usage}{!FREE_ACCESS_MODE && !(catalog && policyFor(catalog, settings.plan, cmd.id).features.includes('message')) ? ' · Editing locked' : ''}</option>)}</select></span><ChevronDown /></label></div>{isOwner && !FREE_ACCESS_MODE && <p className="prix-note">To test premium controls on your private server, use <a href="/owner">Plan Maker → Website & test access</a>. Saved tier permissions still apply.</p>}</Section>
          <AdvancedCommandEditor key={embedCommand} id={embedCommand} value={settings.commands[embedCommand] ?? {}} catalog={catalog} plan={settings.plan} onChange={patch => updateCommand(embedCommand, patch)} />
        </> : view === "identity" ? <>
          <div className="prix-page-heading"><div><p className="prix-eyebrow">MAKE IT YOURS</p><h1>Bot appearance</h1><p>Server-specific prefix and the default look of Prix responses.</p></div><Palette /></div>
          <div className="prix-split"><Section title="Identity & responses"><div className="prix-form-grid"><Field label="Prefix" hint="1–5 characters; no spaces."><Input value={settings.prefix} maxLength={5} onChange={e => setSettings({
                      ...settings,
                      prefix: e.target.value
                    })} /></Field><Field label="Embed colour"><Input type="color" value={settings.accentColor} onChange={e => setSettings({
                      ...settings,
                      accentColor: e.target.value
                    })} /></Field><Field label="Locale"><Input value={settings.locale} onChange={e => setSettings({
                      ...settings,
                      locale: e.target.value
                    })} /></Field><Field label="Timezone"><Input value={settings.timezone} onChange={e => setSettings({
                      ...settings,
                      timezone: e.target.value
                    })} /></Field></div><ListField label="Delegated dashboard role IDs" value={settings.dashboard.managerRoleIds} onChange={managerRoleIds => setSettings({
                  ...settings,
                  dashboard: {
                    managerRoleIds
                  }
                })} /><Field label="Embed footer"><Input maxLength={200} value={settings.embedFooter} onChange={e => setSettings({
                    ...settings,
                    embedFooter: e.target.value
                  })} /></Field><p className="prix-note">These settings do not change the bot account username/avatar. Individual commands can override the embed style.</p></Section><Section title="Response preview"><div className="prix-discord-message"><span className="prix-logo"><Bot /></span><div><b>Prix <small>APP</small></b><div className="prix-embed" style={{
                      borderLeftColor: settings.accentColor
                    }}><b>Server ready</b><p>Use {settings.prefix}help to explore your commands.</p><small>{settings.embedFooter}</small></div></div></div></Section></div>
        </> : <>
          <div className="prix-page-heading"><div><p className="prix-eyebrow">{category ? "CATEGORY CONTROL" : "YOUR SERVER, CONFIGURED"}</p><h1>{selected && category ? selected.name : "Modules"}</h1><p>{selected && category ? selected.description : "Choose a category. Manage its commands and settings together."}</p></div>{!FREE_ACCESS_MODE && <span className="prix-plan-pill"><Crown />{settings.plan}</span>}</div>
          {!category && !search && <div className="prix-stat-strip"><div><strong>{COMMAND_CATEGORIES.length}</strong><span>categories</span></div><div><strong>{COMMAND_CATALOG.length}</strong><span>unique commands</span></div><div><strong>{onCount}</strong><span>server switches on</span></div><div><strong>{settings.prefix}</strong><span>current prefix</span></div></div>}
          {!category && !search && <div className="prix-protection-strip" role="status"><div className="prix-protection-icon"><ShieldCheck /></div><div><strong>Workspace protection is active</strong><p>Discord permissions are checked per server, saves are proxied through the API, and owner tools stay private.</p></div><span className="prix-protection-badge"><span />Protected</span></div>}
          <div className="prix-command-toolbar">{category && <Button variant="outline" onClick={() => {
                navigate('categories');
              }}><ArrowLeft />All categories</Button>}<div className="prix-search"><Search /><Input aria-label="Search commands" placeholder={category ? "Search commands in " + selected?.name + "…" : "Search every command or what it does…"} value={search} onChange={e => setSearch(e.target.value)} /></div>{category && <Toggle label="Category enabled" value={settings.modules[category]} onChange={enabled => setSettings({
                ...settings,
                modules: {
                  ...settings.modules,
                  [category]: enabled
                }
              })} />}</div>
          {(category||search)&&<div className="prix-command-toolbar"><label>Filter <select value={filter} onChange={e=>setFilter(e.target.value)}>{(FREE_ACCESS_MODE ? ['all','enabled','disabled','configured'] : ['all','enabled','disabled','available','locked','configured']).map(v=><option key={v} value={v}>{v}</option>)}</select></label><label>Sort <select value={sort} onChange={e=>setSort(e.target.value)}><option value="name">A–Z</option><option value="category">Category</option></select></label></div>}
          {!category && !search ? <div className="prix-category-grid">{COMMAND_CATEGORIES.map((item, index) => {
                const id = item.id as ModuleKey,
                  Icon = icons[id] ?? Layers3;
                const commands = COMMAND_CATALOG.filter(c => c.category === id);
                const enabled = commands.filter(c => settings.commands[c.id]?.enabled !== false).length;
                return <article className={"prix-category-card category-" + id} key={id}><div className="prix-category-top"><span className="prix-category-icon"><Icon /></span><Switch aria-label={"Enable " + item.name} checked={settings.modules[id]} onCheckedChange={value => setSettings({
                      ...settings,
                      modules: {
                        ...settings.modules,
                        [id]: value
                      }
                    })} /></div><button className="prix-category-open" onClick={() => openCategory(id)}><span className="prix-card-number">{String(index + 1).padStart(2, "0")}</span><h2>{item.name}</h2><p>{captions[id] ?? item.description}</p><div className="prix-module-availability">{!FREE_ACCESS_MODE && <small>{commands.filter(c=>allowed(c)).length}/{commands.length} allowed on {settings.plan}</small>}<small>{stats?.usage?`${stats.usage.byCategory[id]??0} uses · last 24h`:'Usage not loaded'}</small></div><div className="prix-category-footer"><span>{commands.length} commands · {enabled} switches on<br /><b>Open commands & settings</b></span><ChevronRight /></div></button></article>;
              })}{isOwner && <a className="prix-plan-card" href="/owner"><Crown /><h2>{FREE_ACCESS_MODE ? "Owner settings" : "Plan Maker"}</h2><p>{FREE_ACCESS_MODE ? "Website, support and operations settings" : "Prices, tier access and custom promo discounts."}</p><span>Owner only <ArrowUpRight /></span></a>}</div> : <>
            {category && <div className="prix-category-actions"><Button variant="outline" onClick={()=>document.getElementById('prix-module-settings')?.scrollIntoView({behavior:'smooth',block:'start'})}><Settings2/>Category settings</Button><Button variant="outline" onClick={()=>navigate('embeds')}><Palette/>Open embed editor</Button><Button variant="outline" onClick={()=>navigate('logs')}><FileText/>View logs</Button>{category==='tickets'&&<CopyCommandButton command={settings.prefix+'ticket setup'} label="Copy ticket setup"/>}{category==='automod'&&<CopyCommandButton command="/shield spam-enable" label="Copy enable spam filter"/>}</div>}
            {category === "moderation" && <section className="prix-command-row"><h2>Chat packer</h2><p>Send a small message pack in a server text channel. Maximum 5 messages, at least 5 seconds apart, with a Stop button. Requires Manage Messages; mentions never notify.</p><code>{settings.prefix}chatpack text:"Server notice" count:3 interval:5</code><div className="prix-category-actions"><CopyCommandButton command={settings.prefix+'chatpack text:"Server notice" count:3 interval:5'}/><CopyCommandButton command={settings.prefix+'chatpack action:stop'} label="Copy stop command"/></div></section>}
            {category === "tickets" && <section className="prix-command-row"><h2>Set up tickets</h2><p>Run <code>{settings.prefix}ticket setup</code> in your support channel. Prix posts a Create ticket button that keeps working after restarts.</p><p>Optional: <code>/ticket setup support-role:@Support category:Tickets</code>. Each ticket gets a private channel, welcome message and Claim, Close, Transcript and Reopen buttons. Use the settings below for support roles and appearance; ticketpanel commands provide advanced panel editing.</p></section>}
            {category === "automod" && <section className="prix-command-row"><h2>Server protection</h2><p>Use <code>/security status</code> to check raid and nuke monitoring. Only the server owner can configure <code>/security anti-raid</code>, <code>/security anti-nuke</code>, trusted users and the alert channel.</p><p>Filters below handle links, blocked words, emoji, mentions and capitals. <code>/shield spam-enable</code> enables message-rate detection. Choose alert mode first, review normal server activity, then enable containment. Prix needs the listed Discord permissions and a higher role to act.</p></section>}
            {category === "embeds" && <section className="prix-command-row"><h2>Post an announcement</h2><p>Create a saved embed with <code>/embeds create</code>. Edit its title, colour, banner, fields and buttons, then preview it with <code>/announcement preview id:#1</code>.</p><p>Post now: <code>/announcement send id:#1 channel:#updates</code>. For later delivery use <code>/announcement create</code> and choose the saved embed in the template option. Saved embeds and scheduled posts each have their own short number list.</p></section>}
            {category === "reminders" && <section className="prix-command-row"><h2>Reminders stay in your server</h2><p>Use <code>{settings.prefix}reminder 10 "Check the event"</code> in the delivery channel. Manage the result with <code>{settings.prefix}reminders cancel #1</code>. Numbers stay the same after other reminders are deleted.</p><p>Old DM reminders are paused. Use <code>/reminders channel</code> to choose where they should appear, then <code>/reminders reschedule</code>.</p></section>}
            {category && <div className="prix-command-toolbar"><p className="prix-note">{filtered.length} commands · Prefix and slash use the same switches. Discord permissions and server switches still apply.</p><Button variant="outline" onClick={() => {if(!window.confirm(`Change all ${filtered.length} matching commands in this draft?`))return;setSettings(current => ({
                  ...current,
                  commands: {
                    ...current.commands,
                    ...Object.fromEntries(filtered.map(c => [c.id, {
                      ...current.commands[c.id],
                      enabled: true
                    }]))
                  }
                }));}}>Enable shown</Button><Button variant="outline" onClick={() => {if(!window.confirm(`Change all ${filtered.length} matching commands in this draft?`))return;setSettings(current => ({
                  ...current,
                  commands: {
                    ...current.commands,
                    ...Object.fromEntries(filtered.map(c => [c.id, {
                      ...current.commands[c.id],
                      enabled: false
                    }]))
                  }
                }));}}>Disable shown</Button></div>}
            <div className="prix-command-list">{filtered.length === 0 && <div className="prix-empty">No commands match “{search}”. Try a command name or another category.</div>}{filtered.slice(currentCommandPage*20,currentCommandPage*20+20).map(command => {
                  const override = settings.commands[command.id] ?? {},
                    expanded = editing === command.id;
                  return <article key={command.id} className={"prix-command-row" + (expanded ? " expanded" : "")}><div className="prix-command-summary"><span className="prix-command-icon"><Command /></span><button className="prix-command-title" aria-expanded={expanded} onClick={() => setEditing(expanded ? null : command.id)}><code>/{command.command} {command.subcommand}</code><p>{command.summary}</p><small>{command.permission}{!category ? " · " + command.category : ""}</small></button>{!FREE_ACCESS_MODE && <span className={allowed(command) ? "prix-access available" : "prix-access locked"}>{allowed(command) ? <Check /> : <LockKeyhole />}{allowed(command) ? "Tier allows" : "Unavailable"}</span>}<Switch aria-label={"Enable " + command.id} checked={override.enabled !== false} onCheckedChange={enabled => updateCommand(command.id, {
                        enabled
                      })} /><Button variant="ghost" aria-label={"Edit " + command.id} onClick={() => setEditing(expanded ? null : command.id)}><Settings2 />{expanded ? "Close settings" : "Configure"}</Button><CopyCommandButton command={settings.prefix + command.command + " " + command.name} label="Copy name" /></div>
              {expanded && <div className="prix-command-editor">
                <AdvancedCommandEditor key={command.id} id={command.id} value={override} catalog={catalog} plan={settings.plan} onChange={patch => updateCommand(command.id, patch)} />
                <div className="prix-usage"><b>How to use</b><code>{command.usage}</code><code>{settings.prefix}{command.command} {command.name} {(options[command.id] ?? []).map(o => o.name + ':' + (o.type === "string" ? '"value"' : o.type === "user" ? "@member" : o.type === "role" ? "@role" : o.type === "channel" ? "#channel" : o.type === "boolean" ? "true" : "1")).join(" ")}</code><Button variant="outline" size="sm" onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(settings.prefix + command.command + " " + command.name);
                            toast.success("Command name copied. Add its required arguments.");
                          } catch {
                            toast.error("Copy unavailable. Select the command text instead.");
                          }
                        }}><Copy />Copy command name</Button>{command.id === "roles.create" && <p>Also works: <code>{settings.prefix}create role name:&quot;VIP&quot; color:#7955ef</code> and <code>/create role name:VIP</code>.</p>}{(options[command.id] ?? []).length > 0 && <div className="prix-option-chips">{(options[command.id] ?? []).map(o => <span key={o.name}><b>{o.name}</b> · {o.type} · {o.required ? "required" : "optional"}{o.choices ? " · " + o.choices.join("/") : ""}</span>)}</div>}</div>
                {!FREE_ACCESS_MODE && !allowed(command) && <div className="prix-plan-warning"><LockKeyhole /><p>This command is unavailable on the server's current tier. {isOwner ? <>Open <a href="/owner">Plan Maker → Command access</a> to change its availability.</> : "Ask the Prix owner about availability."}</p></div>}
                <div className="prix-form-grid"><Field label="Cooldown (seconds)" hint="Applies to both prefix and slash for each member."><Input type="number" min={1} max={3600} value={override.cooldownSeconds ?? ""} placeholder="Use command default" onChange={e => updateCommand(command.id, {
                            cooldownSeconds: e.target.value === "" ? undefined : Number(e.target.value)
                          })} /></Field><Field label="Custom prefix aliases" hint="Comma-separated; unique names such as vip-create. Slash names stay fixed."><Input value={(override.aliases ?? []).join(",")} onChange={e => updateCommand(command.id, {
                            aliases: e.target.value.toLowerCase().split(",").map(s => s.trim())
                          })} onBlur={() => updateCommand(command.id, {
                            aliases: (override.aliases ?? []).filter(Boolean)
                          })} /></Field><Field label="Embed title override"><Input maxLength={200} value={override.embedTitle ?? ""} placeholder="Use command title" onChange={e => updateCommand(command.id, {
                            embedTitle: e.target.value
                          })} /></Field><Field label="Embed colour override" hint="Empty inherits the server colour."><Input value={override.embedColor ?? ""} maxLength={7} placeholder={settings.accentColor} onChange={e => updateCommand(command.id, {
                            embedColor: e.target.value
                          })} /></Field></div>
                <Field label="Embed footer override"><Input maxLength={200} value={override.embedFooter ?? ""} placeholder={settings.embedFooter} onChange={e => updateCommand(command.id, {
                          embedFooter: e.target.value
                        })} /></Field>
                <div className="prix-form-grid"><ListField label="Allowed role IDs" value={override.allowedRoleIds ?? []} onChange={allowedRoleIds => updateCommand(command.id, {
                          allowedRoleIds
                        })} /><ListField label="Allowed channel IDs" value={override.allowedChannelIds ?? []} onChange={allowedChannelIds => updateCommand(command.id, {
                          allowedChannelIds
                        })} /></div>
                <div className="prix-embed" style={{
                        borderLeftColor: /^#[0-9a-f]{6}$/i.test(override.embedColor ?? "") ? override.embedColor : settings.accentColor
                      }}><b>{override.embedTitle || "/" + command.command + " " + command.name}</b><p>Actual command result appears here. Styling never changes the result or permissions.</p><small>{override.embedFooter || settings.embedFooter}</small></div>
                <Button variant="outline" onClick={() => {
                        if(!window.confirm('Reset this command’s unsaved overrides to defaults?'))return;
                        const commands = {
                          ...settings.commands
                        };
                        delete commands[command.id];
                        setSettings({
                          ...settings,
                          commands
                        });
                      }}>Reset this command to defaults</Button>
              </div>}
              </article>;
                })}</div>
            <div className="prix-command-toolbar"><Button variant="outline" disabled={currentCommandPage===0} onClick={()=>setCommandPage(currentCommandPage-1)}>Previous</Button><span>Page {currentCommandPage+1} / {commandPages} · {filtered.length} matching commands</span><Button variant="outline" disabled={currentCommandPage+1>=commandPages} onClick={()=>setCommandPage(currentCommandPage+1)}>Next</Button></div>
            {category && <div id="prix-module-settings" className="prix-settings-anchor" />}{category && ["welcome", "levels", "logging"].includes(category) && <CommunitySettings category={category as "welcome" | "levels" | "logging"} settings={settings} onChange={setSettings} />}
            {category && !["welcome", "levels", "logging"].includes(category) && <div className="prix-module-settings"><ModuleSettings category={category} settings={settings} update={updateModule} /></div>}
          </>}
        </>}
        </fieldset>
      </main>
      {dirty && <div className="prix-savebar"><span><span className="prix-unsaved-dot" />You have unsaved changes</span><div><Button variant="ghost" disabled={saving} onClick={() => {
            if (window.confirm("Discard all unsaved edits?")) setSettings(JSON.parse(saved));
          }}>Discard</Button><Button disabled={saving || loading} onClick={save}><Save />{saving ? "Saving…" : "Save changes"}</Button></div></div>}
    </div>
  </div>;
}
function ModuleSettings({
  category,
  settings,
  update
}: {
  category: ModuleKey;
  settings: GuildSettings;
  update: <K extends "tickets" | "roles" | "moderation" | "automod">(key: K, patch: Partial<GuildSettings[K]>) => void;
}) {
  if (category === "tickets") return <Section title="Ticket settings" description="Applies to new tickets. Staff and claim checks also apply to existing ticket commands."><div className="prix-form-grid"><Field label="Parent category ID"><Input value={settings.tickets.categoryId} onChange={e => update("tickets", {
          categoryId: e.target.value
        })} /></Field><Field label="Maximum open tickets per member"><Input type="number" min={1} max={20} value={settings.tickets.maxOpenPerUser} onChange={e => update("tickets", {
          maxOpenPerUser: Number(e.target.value)
        })} /></Field></div><ListField label="Support role IDs" value={settings.tickets.supportRoleIds} onChange={supportRoleIds => update("tickets", {
      supportRoleIds
    })} /><Toggle label="Staff must claim before editing" value={settings.tickets.claimRequired} onChange={claimRequired => update("tickets", {
      claimRequired
    })} /><Field label="Welcome title"><Input maxLength={100} value={settings.tickets.welcomeTitle} onChange={e => update("tickets", {
        welcomeTitle: e.target.value
      })} /></Field><Field label="Welcome message"><Textarea maxLength={2000} value={settings.tickets.welcomeMessage} onChange={e => update("tickets", {
        welcomeMessage: e.target.value
      })} /></Field><Field label="Banner image URL" hint="Use a public HTTPS image."><Input value={settings.tickets.bannerUrl} onChange={e => update("tickets", {
        bannerUrl: e.target.value
      })} /></Field><p className="prix-note">Open tickets with /ticket open. Panel publishing, transcripts and auto-close are not connected in this Day2 build; no working controls are advertised for them.</p></Section>;
  if (category === "roles") return <Section title="Role management" description="Discord role hierarchy and role permissions always apply."><ListField label="Delegated role-manager IDs" value={settings.roles.managerRoleIds} onChange={managerRoleIds => update("roles", {
      managerRoleIds
    })} /><Toggle label="Protect integration-managed roles" value={settings.roles.preventManagedRoleChanges} onChange={preventManagedRoleChanges => update("roles", {
      preventManagedRoleChanges
    })} /><p className="prix-note">Prix needs Manage Roles and a position above roles it manages. Newly created roles have no extra permissions. Managed roles are also protected by Discord.</p></Section>;
  if (category === "moderation") return <Section title="Moderation safeguards"><Toggle label="Require an action reason" value={settings.moderation.requireReason} onChange={requireReason => update("moderation", {
      requireReason
    })} /><Toggle label="Require confirmation for high-impact actions" hint="Use confirm:true when required by the command." value={settings.moderation.confirmHighImpactActions} onChange={confirmHighImpactActions => update("moderation", {
      confirmHighImpactActions
    })} /><Toggle label="DM members about moderation actions" value={settings.moderation.dmOnAction} onChange={dmOnAction => update("moderation", {
      dmOnAction
    })} /><ListField label="Protected role IDs" value={settings.moderation.protectedRoleIds} onChange={protectedRoleIds => update("moderation", {
      protectedRoleIds
    })} /></Section>;
  if (category === "automod") return <Section title="AutoMod rules" description="The category and automatic protection must both be ON. Message Content intent must be enabled."><Toggle label="Automatic message protection" value={settings.automod.enabled} onChange={enabled => update("automod", {
      enabled
    })} /><ListField label="Blocked words & phrases" words value={settings.automod.blockedWords} onChange={blockedWords => update("automod", {
      blockedWords
    })} /><div className="prix-form-grid"><Toggle label="Block external links" value={settings.automod.blockLinks} onChange={blockLinks => update("automod", {
        blockLinks
      })} /><Toggle label="Block Discord invites" value={settings.automod.blockInvites} onChange={blockInvites => update("automod", {
        blockInvites
      })} /><Field label="Capital letters threshold (%)" hint="0 disables this check."><Input type="number" min={0} max={100} value={settings.automod.capsPercentage} onChange={e => update("automod", {
          capsPercentage: Number(e.target.value)
        })} /></Field><Field label="Maximum emoji" hint="0 disables this check; counts custom and Unicode emoji."><Input type="number" min={0} max={100} value={settings.automod.maxEmojis} onChange={e => update("automod", {maxEmojis: Number(e.target.value)})} /></Field><Field label="Maximum mentions" hint="0 disables this check."><Input type="number" min={0} max={50} value={settings.automod.maxMentions} onChange={e => update("automod", {
          maxMentions: Number(e.target.value)
        })} /></Field></div><p className="prix-note">Server owners, administrators and members with Manage Server, Manage Messages, Moderate Members, Kick Members or Ban Members bypass message filters automatically. Add other trusted roles below. These exemptions do not bypass anti-raid, anti-nuke or command permissions.</p><ListField label="Additional trusted role IDs (message-filter exemption)" value={settings.automod.exemptRoleIds} onChange={exemptRoleIds => update("automod", {
      exemptRoleIds
    })} /><ListField label="Exempt channel IDs" value={settings.automod.exemptChannelIds} onChange={exemptChannelIds => update("automod", {
      exemptChannelIds
    })} /></Section>;
  return <Section title="Ready to use"><p className="prix-note">No category setup is needed. Use the command editors above for switches, cooldowns, aliases, access restrictions and response styling.</p></Section>;
}
