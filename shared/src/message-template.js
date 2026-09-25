/* message template: bot aur dashboard dono me use hone wala common code. */
const variables = new Set(["user", "username", "server", "channel", "result"]);
export function renderVariables(text, context = {}, maximum = 4096) {
  return String(text ?? "").replace(/\{\{(\w+)\}\}/g, (match, key) => variables.has(key) ? String(context[key] ?? "") : match).slice(0, maximum);
}
export function applyMessageTemplate(data, template, context = {}) {
  if (!template?.enabled) return data;
  const original = (data.embeds ?? []).map(e => e.toJSON ? e.toJSON() : e);
  const result = [data.content, ...original.map(e => [e.title, e.description, ...(e.fields ?? []).map(f => `${f.name}: ${f.value}`)].filter(Boolean).join("\n"))].filter(Boolean).join("\n");
  const values = {
    ...context,
    result
  };
  const description = template.description ? renderVariables(template.description, values) : result;
  const embed = {
    title: renderVariables(template.title, values, 256) || undefined,
    description: (template.description && !template.description.includes("{{result}}") ? `${description}\n\n${result}` : description).slice(0, 3200) || undefined,
    color: parseInt((template.color || "#7955ef").slice(1), 16),
    author: template.author ? {
      name: renderVariables(template.author, values, 100),
      ...(template.authorIcon ? {
        icon_url: template.authorIcon
      } : {})
    } : undefined,
    footer: template.footer ? {
      text: renderVariables(template.footer, values, 200),
      ...(template.footerIcon ? {
        icon_url: template.footerIcon
      } : {})
    } : undefined,
    thumbnail: template.thumbnail ? {
      url: template.thumbnail
    } : undefined,
    image: template.image ? {
      url: template.image
    } : undefined,
    url: template.url || undefined,
    timestamp: template.timestamp ? new Date().toISOString() : undefined,
    fields: (template.fields ?? []).slice(0, 10).map(f => ({
      name: renderVariables(f.name, values, 80),
      value: renderVariables(f.value, values, 120),
      inline: !!f.inline
    }))
  };
  const buttons = (template.buttons ?? []).slice(0, 5).map(b => ({
    type: 2,
    label: b.label.slice(0, 80),
    style: b.action === "link" ? 5 : Number(b.style || 1),
    ...(b.emoji ? {
      emoji: {
        name: b.emoji
      }
    } : {}),
    ...(b.action === "link" ? {
      url: b.url
    } : {
      custom_id: `prix:template:${b.action}`
    })
  }));
  // Keep operational components such as help pagination intact.
  return {
    ...data,
    content: renderVariables(template.content, values, 1000) || undefined,
    embeds: [embed],
    components: data.components?.length ? data.components : buttons.length ? [{
      type: 1,
      components: buttons
    }] : [],
    allowedMentions: {
      parse: [],
      repliedUser: false
    }
  };
}
