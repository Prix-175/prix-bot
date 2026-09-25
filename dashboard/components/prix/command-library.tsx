/* command library ki screen aur buttons. Data save/read API routes ke through hota hai. */
"use client";

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Command, Search } from 'lucide-react';
import { COMMAND_CATALOG, COMMAND_CATEGORIES } from '../../../shared/src/command-catalog.js';
import { COMMAND_OPTIONS } from '../../../shared/src/command-options.js';
import { commandUsage, prefixExample } from '../../../shared/src/command-help.js';
import { commandReadiness } from '../../../shared/src/command-readiness.js';
const size = 18;
export default function CommandLibrary() {
  const [search, setSearch] = useState(''),
    [category, setCategory] = useState('all'),
    [page, setPage] = useState(0),
    [prefix, setPrefix] = useState('!');
  useEffect(()=>{const c=new URLSearchParams(location.search).get('category');if(COMMAND_CATEGORIES.some(x=>x.id===c))setCategory(c!);},[]);
  const commands = useMemo(() => COMMAND_CATALOG.filter(c => (category === 'all' || c.category === category) && `${c.id} ${c.command} ${c.subcommand} ${c.summary} ${c.permission}`.toLowerCase().includes(search.trim().toLowerCase())), [category, search]);
  const pages = Math.max(1, Math.ceil(commands.length / size));
  return <><div className="public-filter"><label className="command-library-search"><Search size={16} /><input type="search" aria-label="Search commands" placeholder="Search a command or what it does" value={search} onChange={e => {
          setSearch(e.target.value);
          setPage(0);
        }} /></label><select aria-label="Command category" value={category} onChange={e => {
        setCategory(e.target.value);
        setPage(0);
      }}><option value="all">All categories</option>{COMMAND_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select><label>Example prefix <input aria-label="Example prefix" className="example-prefix" value={prefix} maxLength={5} onChange={e => setPrefix(e.target.value.replace(/\s/g, ''))} /></label></div><p className="command-library-count">{commands.length} results · Page {page + 1} of {pages}. “How to use” shows all arguments. This prefix only changes examples here.</p><div className="public-command-grid">{commands.slice(page * size, (page + 1) * size).map(c => {
        const readiness = commandReadiness(c.id);
        return <article key={c.id}><span>{COMMAND_CATEGORIES.find(x => x.id === c.category)?.name}</span><h2><Command size={17} />/{c.command} {c.subcommand}</h2><p>{c.summary}</p>{readiness.state !== 'beta' && <small className="command-readiness">{readiness.state === 'in-development' ? 'In development' : 'Limited beta'} · {readiness.note}</small>}<details><summary>How to use</summary><strong>Slash syntax</strong><code>{commandUsage(c)}</code><strong>Prefix example</strong><code>{prefixExample(c, prefix || '!')}</code><small>Replace placeholders with real values. Quote multiword text. Square brackets mark optional fields.</small><ul>{(COMMAND_OPTIONS[c.id] ?? []).map(o => <li key={o.name}><b>{o.name}</b> · {o.required ? 'required' : 'optional'} · {o.type}<p>{o.description}</p>{o.choices && <small>Choices: {o.choices.join(', ')}</small>}{(o.min !== undefined || o.max !== undefined) && <small>Range: {o.min ?? 'any'} to {o.max ?? 'any'}</small>}</li>)}</ul></details><small>Permission: {c.permission}</small></article>;
      })}</div>{!commands.length && <p role="status">No commands match. Try another category or search term.</p>}<div className="command-pager"><button disabled={page === 0} onClick={() => setPage(p => p - 1)} aria-label="Previous command page"><ChevronLeft size={17} /> Previous</button><span>{page + 1} / {pages}</span><button disabled={page + 1 >= pages} onClick={() => setPage(p => p + 1)} aria-label="Next command page">Next <ChevronRight size={17} /></button></div></>;
}
