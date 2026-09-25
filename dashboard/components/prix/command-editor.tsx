/* command editor ki screen aur buttons. Data save/read API routes ke through hota hai. */
"use client";

import { useEffect, useState } from "react";
import { messageTemplateErrors } from "../../../shared/src/message-validation.js";
import { Activity, Eye, Plus, Sparkles, Timer, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { policyFor } from "../../../shared/src/command-policy.js";
import { renderVariables } from "../../../shared/src/message-template.js";
import { LOG_EVENTS } from "../../../shared/src/catalog/community.js";
import type { CommandSettings, MessageTemplate, GuildSettings } from "@/lib/prix-types";
import type { CommercialCatalog } from "@/lib/commercial-types";
const empty: MessageTemplate = {
  enabled: false,
  content: "",
  title: "",
  description: "{{result}}",
  color: "#7955ef",
  author: "",
  authorIcon: "",
  footer: "",
  footerIcon: "",
  thumbnail: "",
  image: "",
  url: "",
  timestamp: false,
  fields: [],
  buttons: []
};
function Field({
  label,
  children
}: {
  label: string;
  children: React.ReactNode;
}) {
  return <label className="prix-field"><span>{label}</span>{children}</label>;
}
function Choice({
  label,
  value,
  items,
  onChange
}: {
  label: string;
  value: string;
  items: string[];
  onChange: (s: string) => void;
}) {
  return <Field label={label}><Select value={value} onValueChange={onChange}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{items.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></Field>;
}
function Toggle({
  label,
  value,
  onChange
}: {
  label: string;
  value: boolean;
  onChange: (b: boolean) => void;
}) {
  return <div className="prix-toggle"><span>{label}</span><Switch aria-label={label} checked={value} onCheckedChange={onChange} /></div>;
}
const permissionNames = ["ViewChannel", "SendMessages", "ReadMessageHistory", "EmbedLinks", "AttachFiles", "AddReactions", "Connect", "Speak", "ManageMessages", "ModerateMembers", "KickMembers", "BanMembers", "ManageRoles", "ManageChannels", "ManageGuild", "ManageWebhooks", "Administrator"];
export function AdvancedCommandEditor({
  id,
  value,
  catalog,
  plan,
  onChange
}: {
  id: string;
  value: CommandSettings;
  catalog: CommercialCatalog | null;
  plan: string;
  onChange: (patch: Partial<CommandSettings>) => void;
}) {
  const policy = policyFor(catalog ?? {
      tiers: []
    }, plan, id),
    allow = (feature: string) => policy.features.includes(feature),
    message = {
      ...empty,
      ...value.message
    };
  const [json, setJson] = useState(''),
    [jsonOpen, setJsonOpen] = useState(false),
    [jsonError, setJsonError] = useState('');
  const [previewSeconds, setPreviewSeconds] = useState(0),
    [previewMode, setPreviewMode] = useState<"discord" | "showcase">("discord");
  useEffect(() => {
    const started = Date.now();
    const timer = window.setInterval(() => setPreviewSeconds(Math.floor((Date.now() - started) / 1000) % 60), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const update = (patch: Partial<MessageTemplate>) => onChange({
    message: {
      ...message,
      ...patch,
      enabled: patch.enabled ?? true
    }
  });
  const preview = (s: string) => renderVariables(s, {
    user: "@Member",
    username: "Member",
    server: "Your server",
    channel: "#general",
    result: "The command completed. Its actual result stays visible."
  });
  const contentLength = [message.content, message.title, message.description, message.footer, ...message.fields.flatMap(field => [field.name, field.value])].join("").length;
  const timerText = `00:${String(previewSeconds).padStart(2, "0")}`;
  return <div className="prix-advanced">
 {id.startsWith("moderation.") && <section className="prix-section"><h3>Short command behaviour</h3><p className="prix-note">Short aliases such as p!ban use the same permission checks.</p><div className="prix-form-grid"><fieldset disabled={!allow("reason")}><Choice label="Reason policy" value={value.reasonPolicy ?? "inherit"} items={["inherit", "required", "optional", "default"]} onChange={v => onChange({
            reasonPolicy: v as CommandSettings["reasonPolicy"]
          })} /><Field label="Default reason"><Input maxLength={300} value={value.defaultReason ?? ""} onChange={e => onChange({
              defaultReason: e.target.value
            })} /></Field></fieldset><fieldset disabled={!allow("confirmation")}><Choice label="Confirmation policy" value={value.confirmationPolicy ?? "inherit"} items={["inherit", "required", "optional"]} onChange={v => onChange({
            confirmationPolicy: v as CommandSettings["confirmationPolicy"]
          })} /></fieldset></div><small>Unavailable controls are disabled; saved values are preserved.</small></section>}
 {id === "roles.create" && <fieldset disabled={!allow("rolePermissions")} className="prix-section"><h3>Default role permissions</h3><p className="prix-note">The caller and Prix must have every granted permission. Explicit command arguments override these defaults.</p><div className="prix-permission-grid">{permissionNames.map(name => <label key={name}><Checkbox checked={value.defaultPermissions?.includes(name) ?? false} onCheckedChange={checked => onChange({
            defaultPermissions: checked ? [...(value.defaultPermissions ?? []), name] : (value.defaultPermissions ?? []).filter(n => n !== name)
          })} />{name.replace(/([a-z])([A-Z])/g, "$1 $2")}</label>)}</div></fieldset>}
 <section className="prix-section"><h3>Message Studio · Embed editor</h3><p className="prix-note">Native Discord embeds support an accent colour. Use the banner image for a designed background. The actual command result stays visible.</p>{!allow("message") && <p className="prix-note">Message editing is locked by this command’s tier policy. Your saved design stays intact. The server manager can compare plans; the Prix owner can enable Message editing in Plan Maker.</p>}<fieldset disabled={!allow("message")}>
 <div className="prix-editor-toolbar"><Button variant="outline" onClick={() => {
            setJson(JSON.stringify(message, null, 2));
            setJsonOpen(v => !v);
            setJsonError('');
          }}>{jsonOpen ? 'Close JSON editor' : 'Edit template JSON'}</Button><Button variant="outline" onClick={() => {
            if (window.confirm('Reset this response template? Save changes to apply the reset.')) update({
              ...empty,
              enabled: false
            });
          }}>Reset template</Button></div>
 {jsonOpen && <div><label className="prix-field"><span>Manual template JSON</span><textarea aria-label="Manual template JSON" spellCheck={false} className="prix-json-editor" value={json} onChange={e => setJson(e.target.value)} /></label><Button onClick={() => {
            try {
              const parsed = JSON.parse(json);
              const errors = messageTemplateErrors(parsed);
              if (errors.length) {
                setJsonError(errors.join('\n'));
                return;
              }
              update(parsed);
              setJsonError('');
              setJsonOpen(false);
            } catch {
              setJsonError('Invalid JSON. Check commas, quotes and brackets.');
            }
          }}>Apply JSON to draft</Button>{jsonError && <p className="setup-error" role="alert">{jsonError}</p>}<p className="prix-note">This is a Prix template object, including buttons. Apply it, then use Save changes at the top.</p></div>}
 <Toggle label="Use custom message" value={message.enabled} onChange={enabled => update({
          enabled
        })} />
 <div className="prix-preview-toolbar"><div className="prix-preview-toolbar-title"><span className="prix-eyebrow">STUDIO CANVAS</span><strong>Live response preview</strong></div><div className="prix-preview-modes"><button type="button" className={previewMode === "discord" ? "active" : ""} onClick={() => setPreviewMode("discord")}><Eye />Discord</button><button type="button" className={previewMode === "showcase" ? "active" : ""} onClick={() => setPreviewMode("showcase")}><Sparkles />Showcase</button></div><span className="prix-preview-live"><span />Auto-updating</span></div>
 <div className="prix-preview-metrics"><div><small>CONTENT LOAD</small><b>{contentLength.toLocaleString()}<em>/ 6,000</em></b><span className="prix-meter"><i style={{
                width: `${Math.min(100, Math.round(contentLength / 60))}%`
              }} /></span></div><div><small>EMBED FIELDS</small><b>{message.fields.length}<em>/ 10</em></b></div><div><small>ACTION BUTTONS</small><b>{message.buttons.length}<em>/ 5</em></b></div><div><small>LOCAL COUNTER</small><b><Timer /> {timerText}</b></div></div>
 <div className="prix-message-grid"><div><Choice label="Template" value="custom" items={["custom", "welcome", "support", "announcement"]} onChange={v => {
              if (v !== "custom") update({
                enabled: true,
                title: ({
                  welcome: "Welcome to {{server}}",
                  support: "Prix Support",
                  announcement: "Server update"
                } as Record<string, string>)[v],
                description: "{{result}}",
                color: "#7955ef"
              });
            }} />
 {(["content", "title", "description"] as const).map(key => <Field key={key} label={{
              content: "Message text",
              title: "Title",
              description: "Description"
            }[key]}><Textarea rows={key === "description" ? 4 : 2} maxLength={key === "content" ? 1000 : key === "title" ? 256 : 3500} value={message[key]} onChange={e => update({
                [key]: e.target.value
              })} /></Field>)}
 <div className="prix-form-grid">{(["color", "author", "authorIcon", "footer", "footerIcon", "thumbnail", "image", "url"] as const).map(key => <Field label={{
                color: "Accent colour",
                author: "Author name",
                authorIcon: "Author icon URL",
                footer: "Footer",
                footerIcon: "Footer icon URL",
                thumbnail: "Thumbnail URL",
                image: "Banner / background image URL",
                url: "Title link URL"
              }[key]} key={key}><Input type={key === "color" ? "color" : "text"} value={message[key]} maxLength={key === "author" ? 100 : key === "footer" ? 200 : 2048} onChange={e => update({
                  [key]: e.target.value
                })} /></Field>)}</div><Toggle label="Show timestamp" value={message.timestamp} onChange={timestamp => update({
              timestamp
            })} /><p className="prix-note">{"Variables: {{user}}, {{username}}, {{server}}, {{channel}}, {{result}}. Images and links use HTTPS."}</p></div>
 <div className={"prix-message-preview prix-message-preview-" + previewMode}><div className="prix-preview-windowbar"><span><i /><i /><i /></span><small><Activity /> PRIX MESSAGE STUDIO</small><span className="prix-preview-status">LIVE</span></div><div className="prix-preview-counter"><div><small>{previewMode === "showcase" ? "SHOWCASE SIGNAL" : "LIVE PREVIEW"}</small><b>{timerText}</b><span>counter preview · local only</span></div><div className="prix-counter-orbit"><i /><i /><i /></div></div><p>{preview(message.content)}</p><div className="prix-embed" style={{
              borderLeftColor: message.color
            }}>{message.author && <small>{preview(message.author)}</small>}{message.thumbnail && <img alt="Thumbnail preview" src={message.thumbnail} className="prix-thumbnail" referrerPolicy="no-referrer" />}<b>{preview(message.title)}</b><p>{preview(message.description)}</p><div className="prix-preview-fields">{message.fields.map((f, n) => <div key={n} style={{
                  gridColumn: f.inline ? undefined : "1/-1"
                }}><b>{preview(f.name)}</b><p>{preview(f.value)}</p></div>)}</div>{message.image && <img src={message.image} alt="Banner preview" className="prix-banner" referrerPolicy="no-referrer" />}<small>{preview(message.footer)}{message.timestamp ? " • Today at 12:00" : ""}</small></div><div className="prix-preview-buttons">{message.buttons.map((b, n) => <span key={n} className={"button-style-" + b.style}>{b.emoji} {b.label}{b.action === "link" ? " ↗" : ""}</span>)}</div></div></div>
 <h4>Embed fields</h4>{message.fields.map((f, n) => <div className="prix-form-grid" key={n}><Field label="Field name"><Input value={f.name} maxLength={80} onChange={e => update({
              fields: message.fields.map((x, j) => j === n ? {
                ...x,
                name: e.target.value
              } : x)
            })} /></Field><Field label="Value"><Input value={f.value} maxLength={120} onChange={e => update({
              fields: message.fields.map((x, j) => j === n ? {
                ...x,
                value: e.target.value
              } : x)
            })} /></Field><Toggle label="Inline" value={f.inline} onChange={inline => update({
            fields: message.fields.map((x, j) => j === n ? {
              ...x,
              inline
            } : x)
          })} /><Button variant="ghost" aria-label="Remove field" onClick={() => update({
            fields: message.fields.filter((_, j) => j !== n)
          })}><Trash2 /></Button></div>)}<Button variant="outline" disabled={message.fields.length >= 10} onClick={() => update({
          fields: [...message.fields, {
            name: "Field",
            value: "Value",
            inline: false
          }]
        })}><Plus />Field</Button>
 <h4>Buttons</h4>{message.buttons.map((b, n) => {
          const patch = (p: Partial<typeof b>) => update({
            buttons: message.buttons.map((x, j) => j === n ? {
              ...x,
              ...p
            } : x)
          });
          return <div className="prix-button-editor" key={n}><Field label="Label"><Input maxLength={80} value={b.label} onChange={e => patch({
                label: e.target.value
              })} /></Field><Field label="Unicode emoji"><Input maxLength={20} value={b.emoji} onChange={e => patch({
                emoji: e.target.value
              })} /></Field><Choice label="Action" value={b.action} items={["link", "help", "ticket"]} onChange={v => patch({
              action: v as typeof b.action
            })} />{b.action === "link" ? <Field label="HTTPS destination"><Input value={b.url} onChange={e => patch({
                url: e.target.value
              })} /></Field> : <Choice label="Style: 1 blue, 2 grey, 3 green, 4 red" value={String(b.style)} items={["1", "2", "3", "4"]} onChange={v => patch({
              style: Number(v)
            })} />}<Button variant="ghost" aria-label="Remove button" onClick={() => update({
              buttons: message.buttons.filter((_, j) => j !== n)
            })}><Trash2 /></Button></div>;
        })}<Button variant="outline" disabled={message.buttons.length >= 5} onClick={() => update({
          buttons: [...message.buttons, {
            label: "Help",
            emoji: "",
            style: 1,
            action: "help",
            url: ""
          }]
        })}><Plus />Button</Button>
 </fieldset></section></div>;
}
export function CommunitySettings({
  category,
  settings,
  onChange
}: {
  category: "welcome" | "levels" | "logging";
  settings: GuildSettings;
  onChange: (s: GuildSettings) => void;
}) {
  const c = settings.community[category],
    update = (patch: object) => onChange({
      ...settings,
      community: {
        ...settings.community,
        [category]: {
          ...c,
          ...patch
        }
      }
    });
  return <section className="prix-section"><div className="prix-section-body"><h2>{category} settings</h2><Toggle label="Enable background feature" value={c.enabled} onChange={enabled => update({
        enabled
      })} /><Field label="Destination channel ID"><Input value={c.channelId} onChange={e => update({
          channelId: e.target.value
        })} /></Field>
 {category === "welcome" && <><Field label="Welcome message"><Textarea value={settings.community.welcome.message} maxLength={1500} onChange={e => update({
            message: e.target.value
          })} /></Field><Field label="Banner HTTPS URL"><Input value={settings.community.welcome.banner} onChange={e => update({
            banner: e.target.value
          })} /></Field><Field label="Accent"><Input type="color" value={settings.community.welcome.color} onChange={e => update({
            color: e.target.value
          })} /></Field><Toggle label="Send welcome DM" value={settings.community.welcome.dm} onChange={dm => update({
          dm
        })} /><p className="prix-note">Joining events need Server Members Intent. Manage join roles with /welcome join-role and /welcome remove-role.</p></>}
 {category === "levels" && <><Field label="XP per message"><Input type="number" min={1} max={100} value={settings.community.levels.xpRate} onChange={e => update({
            xpRate: Number(e.target.value)
          })} /></Field><Field label="Award cooldown seconds"><Input type="number" min={10} max={3600} value={settings.community.levels.cooldown} onChange={e => update({
            cooldown: Number(e.target.value)
          })} /></Field><p className="prix-note">Configure role rewards with /levels reward-add. Message Content Intent is required.</p></>}
 {category === "logging" && <><Field label="Retention days"><Input type="number" min={1} max={365} value={settings.community.logging.retentionDays} onChange={e => update({
            retentionDays: Number(e.target.value)
          })} /></Field>{LOG_EVENTS.map(event => <Toggle key={event} label={event.replaceAll("_", " ")} value={settings.community.logging.events.includes(event)} onChange={checked => update({
          events: checked ? [...settings.community.logging.events, event] : settings.community.logging.events.filter(e => e !== event)
        })} />)}</>}
 </div></section>;
}
