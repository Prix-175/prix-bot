/* audit commands: project chalane ya check karne ka helper script. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMMAND_CATALOG, COMMAND_CATEGORIES } from '../shared/src/command-catalog.js';
import { COMMAND_OPTIONS } from '../shared/src/command-options.js';
import { commandReadiness } from '../shared/src/command-readiness.js';
import { DEFAULT_COMMERCIAL_CATALOG } from '../shared/src/commercial-catalog.js';
import { mergeGuildSettings } from '../shared/src/settings.js';
import { commandUsage, prefixExample } from '../shared/src/command-help.js';
import { resolvePrefix, parseArguments, tokenize } from '../bot/src/handlers/routing/prefix-router.js';
import { createRegistry } from '../bot/src/registry.js';
import { CATALOG_PERMISSIONS } from '../bot/src/handlers/routing/command-permissions.js';
import { commandDetails, home } from '../bot/src/handlers/information/help.js';
function checkPayload(payload) {
  let chars = 0;
  for (const embed of payload.embeds ?? []) {
    const e = embed.toJSON();
    const strings = [e.title ?? '', e.description ?? '', e.footer?.text ?? '', e.author?.name ?? ''];
    if ((e.title?.length ?? 0) > 256 || (e.description?.length ?? 0) > 4096 || (e.fields?.length ?? 0) > 25) throw new Error('Embed size exceeds Discord limit');
    for (const field of e.fields ?? []) {
      if (field.name.length > 256 || field.value.length > 1024) throw new Error('Help field exceeds Discord limit');
      strings.push(field.name, field.value);
    }
    chars += strings.join('').length;
  }
  if (chars > 6000) throw new Error('Help response exceeds 6000 embed characters');
  if ((payload.components?.length ?? 0) > 5) throw new Error('Too many component rows');
  for (const row of payload.components ?? []) row.toJSON();
}
export async function auditCommands() {
  const registry = createRegistry(),
    settings = mergeGuildSettings({
      prefix: 'p!'
    });
  const services = {
    commercialCache: {
      get: async () => DEFAULT_COMMERCIAL_CATALOG
    }
  };
  const ids = new Set(),
    rows = [],
    failures = [];
  for (const command of COMMAND_CATALOG) {
    const issues = [];
    try {
      if (ids.has(command.id)) throw new Error('Duplicate catalog ID');
      ids.add(command.id);
      const handler = registry.get(command.command);
      if (!handler) throw new Error('Missing handler root');
      const json = handler.data.toJSON();
      if (!(json.options ?? []).some(o => o.name === command.subcommand)) throw new Error('Missing slash subcommand');
      if (handler.commandId?.({
        options: {
          getSubcommand: () => command.subcommand
        }
      }) !== command.id) throw new Error('Handler policy ID mismatch');
      const route = resolvePrefix(`${command.command} ${command.subcommand}`, settings);
      if (route?.definition?.id !== command.id) throw new Error('Prefix route mismatch');
      const options = COMMAND_OPTIONS[command.id] ?? [];
      const registered = json.options.find(o => o.name === command.subcommand).options ?? [];
      if (registered.length !== options.length || registered.some(o => !options.some(x => x.name === o.name))) throw new Error('Prefix/slash options differ');
      const exampleRoute = resolvePrefix(prefixExample(command, '').trim(), settings);
      parseArguments(command, exampleRoute.args);
      if (!['Everyone', 'Server Owner', 'Ticket staff'].includes(command.permission) && !CATALOG_PERMISSIONS[command.permission]) throw new Error('Unknown permission');
      checkPayload(await commandDetails(settings, services, command));
    } catch (error) {
      issues.push(error.message);
      failures.push({
        id: command.id,
        issue: error.message
      });
    }
    rows.push({
      id: command.id,
      category: command.category,
      slash: `/${command.command} ${command.subcommand}`,
      permission: command.permission,
      ...commandReadiness(command.id),
      usage: commandUsage(command),
      prefixExample: prefixExample(command, settings.prefix),
      structuralChecks: issues.length ? 'FAIL' : 'PASS',
      issues,
      liveDiscordCheck: 'NOT RUN'
    });
  }
  let helpPages = 0;
  for (const category of COMMAND_CATEGORIES) {
    const count = COMMAND_CATALOG.filter(c => c.category === category.id).length;
    for (let page = 0; page < Math.ceil(count / 6); page++) {
      try {
        checkPayload(await home(settings, services, category.id, page));
        helpPages++;
      } catch (error) {
        failures.push({
          id: `help:${category.id}:${page}`,
          issue: error.message
        });
      }
    }
  }
  for (let page = 0; page < 2; page++) checkPayload(await home(settings, services, undefined, page));
  return {
    catalogCommands: rows.length,
    categories: COMMAND_CATEGORIES.length,
    slashRoots: registry.list().length,
    helpCategoryPages: helpPages,
    inDevelopment: rows.filter(r => r.state === 'in-development').length,
    limited: rows.filter(r => r.state === 'limited').length,
    failures,
    scope: 'Static catalog routing, prefix parsing, permission-label coverage and help payload validation. No live Discord API calls or production data used. Separate suites cover selected handler behavior; this report is not full functional certification.',
    commands: rows
  };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await auditCommands();
  mkdirSync('docs/audits', {
    recursive: true
  });
  writeFileSync('docs/audits/COMMAND-AUDIT.json', JSON.stringify(report, null, 2) + '\n');
  writeFileSync('docs/audits/COMMAND-AUDIT.txt', ['PRIX COMMAND AUDIT', report.scope, '', ...COMMAND_CATEGORIES.flatMap(category => [category.name.toUpperCase(), ...report.commands.filter(c => c.category === category.id).map(c => `${c.structuralChecks} | ${c.slash} | ${c.permission} | ${c.state}\n  ${c.prefixExample}\n  ${c.note}${c.issues.length ? '\n  ISSUE: ' + c.issues.join('; ') : ''}`), ''])].join('\n'));
  console.log(JSON.stringify({
    ...report,
    commands: undefined
  }, null, 2));
  process.exitCode = report.failures.length ? 1 : 0;
}
