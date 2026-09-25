import { recordRef } from "../../services/records.js";
/* embeds ka editor handler. Interaction se input leta hai aur result/reply deta hai. */
import { createRecord, findRecord, updateRecord } from '../../services/records.js';
import { applyMessageTemplate } from '../../../../shared/src/message-template.js';
import { messageTemplateErrors } from '../../../../shared/src/message-validation.js';
import { userError } from '../../utils/discord.js';
import { text, num, say, list, upload, hex, https, sendChannel } from '../../utils/content-helpers.js';
export const blankTemplate = () => ({
  enabled: true,
  content: '',
  title: '',
  description: '',
  color: '#7955ef',
  author: '',
  authorIcon: '',
  footer: '',
  footerIcon: '',
  thumbnail: '',
  image: '',
  url: '',
  timestamp: false,
  fields: [],
  buttons: []
});
export async function embedCommands({
  interaction: i,
  settings
}, db) {
  const a = i.options.getSubcommand(),
    guild = i.guildId,
    owner = i.user.id;
  // list command ka kaam yahan hota hai.
  if (a === 'list') {
    const r = await db.query("SELECT * FROM community_records WHERE guild_id=$1 AND category='embeds' ORDER BY created_at DESC LIMIT 100", [guild]);
    return say(settings, 'Saved embeds', list(r.rows));
  }
  if (['create', 'import'].includes(a)) {
    let template = blankTemplate();
    // create command ka kaam yahan hota hai.
    if (a === 'create') {
      template.title = text(i, 'title');
      template.description = text(i, 'text');
    } else {
      try {
        template = JSON.parse(text(i, 'json'));
      } catch {
        throw userError('Invalid JSON. Export an existing template for an example.');
      }
    }
    const errors = messageTemplateErrors(template);
    if (errors.length) throw userError(errors.join('\n'));
    const r = await createRecord(db, {
      guild,
      category: 'embeds',
      owner,
      title: template.title || 'Embed',
      data: {
        template,
        history: []
      },
      limit: 100
    });
    return say(settings, 'Embed saved', recordRef(r));
  }
  const r = await findRecord(db, guild, 'embeds', text(i, 'id'), owner),
    t = r.data.template;
  // delete command ka kaam yahan hota hai.
  if (a === 'delete') {
    await db.query('DELETE FROM community_records WHERE id=$1', [r.id]);
    return say(settings, 'Embed deleted', recordRef(r));
  }
  // export command ka kaam yahan hota hai.
  if (a === 'export') return upload(t, 'prix-embed');
  // history command ka kaam yahan hota hai.
  if (a === 'history') return say(settings, 'Embed delivery history', (r.data.history || []).map(h => `<#${h.channel}> • ${h.at}`).join('\n'));
  // clone command ka kaam yahan hota hai.
  if (a === 'clone') {
    const copy = await createRecord(db, {
      guild,
      category: 'embeds',
      owner,
      title: text(i, 'title'),
      data: {
        template: {
          ...t,
          title: text(i, 'title')
        },
        history: []
      },
      limit: 100
    });
    return say(settings, 'Embed copied', recordRef(copy));
  }
  if (a === 'show' || a === 'send' || a === 'validate') {
    const errors = messageTemplateErrors(t);
    if (errors.length) throw userError(errors.join('\n'));
    // validate command ka kaam yahan hota hai.
    if (a === 'validate') return say(settings, 'Valid embed', 'Template structure and limits passed. Remote image availability is checked by Discord when sent.');
    const payload = applyMessageTemplate({}, t, {
      username: i.user.username,
      user: `<@${owner}>`,
      server: i.guild.name,
      channel: `<#${i.channelId}>`
    });
    if (!payload.embeds[0].title && !payload.embeds[0].description && !payload.embeds[0].image && !payload.embeds[0].fields?.length) throw userError('Add a title, description, image or field before sending.');
    // show command ka kaam yahan hota hai.
    if (a === 'show') return {
      ...payload,
      ephemeral: true
    };
    const channel = i.options.getChannel('channel');
    await sendChannel(i, channel, payload);
    await updateRecord(db, r, {
      data: {
        history: [{
          channel: channel.id,
          at: new Date().toISOString()
        }, ...(r.data.history || [])].slice(0, 25)
      }
    });
    return say(settings, 'Embed published', `Sent to <#${channel.id}>.`);
  }
  if (['title', 'description', 'footer', 'author'].includes(a)) t[a] = text(i, 'text');else // color command ka kaam yahan hota hai.
    if (a === 'color') t.color = hex(text(i, 'hex'));else if (['image', 'thumbnail', 'url'].includes(a)) t[a] = https(text(i, 'url'));else // timestamp command ka kaam yahan hota hai.
      if (a === 'timestamp') t.timestamp = i.options.getBoolean('enabled');else // field-add command ka kaam yahan hota hai.
        if (a === 'field-add') t.fields.push({
          name: text(i, 'name'),
          value: text(i, 'value'),
          inline: false
        });else // field-remove command ka kaam yahan hota hai.
          if (a === 'field-remove') {
            if (num(i, 'position') > t.fields.length) throw userError('That field position does not exist.');
            t.fields.splice(num(i, 'position') - 1, 1);
          } else // fields-clear command ka kaam yahan hota hai.
            if (a === 'fields-clear') t.fields = [];else // button-add command ka kaam yahan hota hai.
              if (a === 'button-add') t.buttons.push({
                label: text(i, 'label'),
                url: https(text(i, 'url')),
                action: 'link',
                emoji: '',
                style: 1
              });else // button-remove command ka kaam yahan hota hai.
                if (a === 'button-remove') {
                  if (num(i, 'position') > t.buttons.length) throw userError('That button position does not exist.');
                  t.buttons.splice(num(i, 'position') - 1, 1);
                } else // buttons-clear command ka kaam yahan hota hai.
                  if (a === 'buttons-clear') t.buttons = [];else throw userError('Unknown embed action.');
  const errors = messageTemplateErrors(t);
  if (errors.length) throw userError(errors.join('\n'));
  await updateRecord(db, r, {
    title: t.title || r.title,
    data: {
      template: t
    }
  });
  return say(settings, 'Embed updated', recordRef(r));
}
