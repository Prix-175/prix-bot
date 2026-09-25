import {PublicHeader,PublicFooter} from '@/components/prix/public-site';
import Link from 'next/link';
const sections=[
 ['Start here','Sign in with Discord, choose a server you manage, then add Prix if it is missing. Use setup to choose a prefix and update channel.','/servers','Choose server'],
 ['Modules and commands','Open Modules, choose a category and review its settings. Search by name or alias, filter availability, then open a command for usage, permissions and examples. Bulk switches change your draft; Save publishes it.','/commands','Command reference'],
 ['Embeds and customization','Choose a category and command in Embed editor. Allowed template fields include text, colour, images, fields and supported buttons. Preview before saving. Discord controls the actual message background; it is not a custom CSS canvas.','/dashboard?view=embeds','Open embed editor'],
 ['Using Prix','Prix is a free-to-use Discord bot. Configure commands and customization for your server. Discord permissions and service capacity limits still apply.','/setup?tier=free','Set up Prix'],
 ['Troubleshooting','If a save fails, keep the draft and read the error. Recheck server access, refresh after resolving a connection issue, or contact support with the reference ID. Never include your bot token, API keys, password or .env.','/contact','Get support'],
 ['Privacy and operations','Only authorized server managers can change server settings. Contact options and beta information are available across the site. Plans, permissions and logs are checked by the server.','/legal','Read policies']
];
export default function Docs(){return <div className="public-shell"><PublicHeader/><main className="public-page"><p className="public-kicker">SETUP & DOCUMENTATION</p><h1>Configure Prix step by step.</h1><p>Start with one server. Enable the tools you need and test changes in Discord.</p><div className="overview17-grid">{sections.map(([title,body,url,label],i)=><article key={title} id={'step-'+(i+1)}><h2>{i+1}. {title}</h2><p>{body}</p><Link href={url}>{label} →</Link></article>)}</div></main><PublicFooter/></div>;}
