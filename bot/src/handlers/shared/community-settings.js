/* Welcome, levels aur logging ki settings aur replies sambhalta hai. */
import { AttachmentBuilder, PermissionFlagsBits } from "discord.js";
import { randomUUID } from "node:crypto";
import { COMMUNITY_DEFAULTS, LOG_EVENTS } from "../../../../shared/src/catalog/community.js";
import { renderVariables } from "../../../../shared/src/message-template.js";
import { baseEmbed, ensureManageableRole, userError } from "../../utils/discord.js";
import { rolePermissions } from "../../utils/role-permissions.js";
export const levelFor = xp => Math.floor(Math.sqrt(Number(xp) / 100));
export function welcomePayload(settings, member) {
  const c = settings.community.welcome;
  const embed = baseEmbed({
    ...settings,
    accentColor: c.color
  }, "Welcome", renderVariables(c.message, {
    user: "<@" + member.id + ">",
    username: member.user.username,
    server: member.guild.name
  }, 3500));
  if (c.banner) embed.setImage(c.banner);
  return {
    embeds: [embed],
    allowedMentions: {
      parse: []
    }
  };
}
export async function saveCommunity(settings, category, changes, interaction, services) {
  const value = {
    ...settings.community[category],
    ...changes
  };
  const result = await services.database.pool.query("UPDATE guild_settings SET settings=jsonb_set(settings,'{community}',COALESCE(settings->'community','{}'::jsonb) || jsonb_build_object($3::text,$4::jsonb)),version=version+1,updated_at=NOW() WHERE guild_id=$1 AND version=$2 RETURNING version", [interaction.guildId, settings.version, category, JSON.stringify(value)]);
  if (!result.rowCount) {
    services.settingsCache.invalidate(interaction.guildId);
    throw userError("Settings changed elsewhere. Try again.");
  }
  services.settingsCache.invalidate(interaction.guildId);
  await services.settingsCache.publish?.(interaction.guildId, Number(result.rows[0].version)).catch(() => {});
  await services.database.pool.query("INSERT INTO audit_events(guild_id,actor_id,action,target_type,target_id,request_id,metadata) VALUES($1,$2,$3,'SETTINGS',$4,$5,$6)", [interaction.guildId, interaction.user.id, "COMMUNITY_SETTINGS_UPDATED", category, randomUUID(), JSON.stringify({
    fields: Object.keys(changes)
  })]);
}
export async function executeCommunityConfig(category, {
  interaction: i,
  settings,
  services
}) {
  const action = i.options.getSubcommand(),
    c = settings.community[category],
    pool = services.database.pool;
  const text = name => i.options.getString(name),
    num = name => i.options.getInteger(name),
    say = (title, description) => i.reply({
      embeds: [baseEmbed(settings, title, description)],
      ephemeral: true
    });
  const change = async value => {
    await saveCommunity(settings, category, value, i, services);
    return say(category + " updated", "Settings saved.");
  };
  // status command ka kaam yahan hota hai.
  if (action === "status") return say(category + " settings", JSON.stringify(c, null, 2));
  if (action === "enable" && category === "welcome" && !services.config.ENABLE_MEMBER_EVENTS) throw userError("Enable Server Members Intent in Discord Developer Portal, set ENABLE_MEMBER_EVENTS=true in .env, then restart Prix.");
  if (action === "enable" && category === "levels" && !services.config.ENABLE_MESSAGE_FEATURES) throw userError("Enable message features and Message Content Intent before enabling chat XP.");
  if (["enable", "disable"].includes(action)) return change({
    enabled: action === "enable"
  });
  // channel command ka kaam yahan hota hai.
  if (action === "channel") {
    const channel = i.options.getChannel("channel", true);
    if (!channel.isTextBased() || !channel.permissionsFor(i.guild.members.me)?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) throw userError("Choose a text channel where Prix can view, send messages and embed links.");
    return change({
      channelId: channel.id
    });
  }
  if (category === "welcome") {
    // message command ka kaam yahan hota hai.
    if (action === "message") return change({
      message: text("text")
    });
    // banner command ka kaam yahan hota hai.
    if (action === "banner") {
      if (!/^https:\/\/\S+$/.test(text("url"))) throw userError("Use an HTTPS image URL.");
      return change({
        banner: text("url")
      });
    }
    // color command ka kaam yahan hota hai.
    if (action === "color") {
      if (!/^#[0-9a-f]{6}$/i.test(text("hex"))) throw userError("Use a six-digit HEX colour.");
      return change({
        color: text("hex")
      });
    }
    // dm command ka kaam yahan hota hai.
    if (action === "dm") return change({
      dm: i.options.getBoolean("enabled", true)
    });
    // variables command ka kaam yahan hota hai.
    if (action === "variables") return say("Welcome variables", "{{user}} • member mention\n{{username}} • account name\n{{server}} • server name");
    // preview command ka kaam yahan hota hai.
    if (action === "preview") return i.reply({
      ...welcomePayload(settings, i.member),
      ephemeral: true
    });
    // test command ka kaam yahan hota hai.
    if (action === "test") {
      const channel = await i.guild.channels.fetch(c.channelId).catch(() => null);
      if (!channel?.isTextBased()) throw userError("Set a welcome channel first.");
      await channel.send(welcomePayload(settings, i.member));
      return say("Test sent", "Check the configured welcome channel.");
    }
    if (["join-role", "remove-role"].includes(action)) {
      const role = i.options.getRole("role", true);
      ensureManageableRole(i, role);
      // join-role command ka kaam yahan hota hai.
      if (action === "join-role") {
        rolePermissions(role.permissions.toArray(), i);
        if (role.permissions.has(PermissionFlagsBits.Administrator)) throw userError("Administrator roles cannot be assigned automatically on join.");
      }
      const ids = action === "join-role" ? [...new Set([...c.roleIds, role.id])] : c.roleIds.filter(id => id !== role.id);
      if (ids.length > 5) throw userError("At most five join roles are supported.");
      return change({
        roleIds: ids
      });
    }
    // joins command ka kaam yahan hota hai.
    if (action === "joins") {
      const result = await pool.query("SELECT target_id,created_at FROM community_events WHERE guild_id=$1 AND action='member_join' ORDER BY created_at DESC LIMIT 15", [i.guildId]);
      return say("Recorded joins", result.rows.map(r => r.target_id + " • " + new Date(r.created_at).toISOString()).join("\n") || "No recorded joins. Enable the member_join logging event to record future joins.");
    }
    // reset command ka kaam yahan hota hai.
    if (action === "reset") return change(structuredClone(COMMUNITY_DEFAULTS.welcome));
  }
  if (category === "levels") {
    if (["rank", "profile"].includes(action)) {
      const user = i.options.getUser("member") ?? i.user;
      const result = await pool.query("SELECT xp,(SELECT COUNT(*)+1 FROM member_xp b WHERE b.guild_id=a.guild_id AND b.xp>a.xp) AS rank FROM member_xp a WHERE guild_id=$1 AND user_id=$2", [i.guildId, user.id]);
      const row = result.rows[0] ?? {
          xp: 0,
          rank: "unranked"
        },
        level = levelFor(row.xp);
      return say(user.username + " • level " + level, "XP: " + row.xp + "\nRank: " + row.rank + "\nNext level: " + (level + 1) ** 2 * 100 + " XP");
    }
    // leaderboard command ka kaam yahan hota hai.
    if (action === "leaderboard") {
      const result = await pool.query("SELECT user_id,xp FROM member_xp WHERE guild_id=$1 ORDER BY xp DESC,user_id LIMIT 15", [i.guildId]);
      return say("Server leaderboard", result.rows.map((r, n) => n + 1 + ". <@" + r.user_id + "> • " + r.xp + " XP • level " + levelFor(r.xp)).join("\n") || "No XP yet.");
    }
    // xp-rate command ka kaam yahan hota hai.
    if (action === "xp-rate") return change({
      xpRate: num("amount")
    });
    // cooldown command ka kaam yahan hota hai.
    if (action === "cooldown") return change({
      cooldown: num("seconds")
    });
    // rewards command ka kaam yahan hota hai.
    if (action === "rewards") return say("Level rewards", c.rewards.map(r => "Level " + r.level + " → <@&" + r.roleId + ">").join("\n") || "No rewards configured.");
    // reward-add command ka kaam yahan hota hai.
    if (action === "reward-add") {
      const role = i.options.getRole("role", true);
      ensureManageableRole(i, role);
      rolePermissions(role.permissions.toArray(), i);
      if (role.permissions.has([PermissionFlagsBits.Administrator], false)) throw userError("Administrator roles cannot be XP rewards.");
      const rewards = [...c.rewards.filter(r => r.level !== num("level")), {
        level: num("level"),
        roleId: role.id
      }];
      if (rewards.length > 25) throw userError("At most 25 rewards are supported.");
      return change({
        rewards
      });
    }
    // reward-remove command ka kaam yahan hota hai.
    if (action === "reward-remove") return change({
      rewards: c.rewards.filter(r => r.level !== num("level"))
    });
    // reset command ka kaam yahan hota hai.
    if (action === "reset") {
      if (i.options.getBoolean("confirm") !== true) throw userError("Pass confirm:true to reset all XP.");
      await pool.query("DELETE FROM member_xp WHERE guild_id=$1", [i.guildId]);
    } else // reset-user command ka kaam yahan hota hai.
      if (action === "reset-user") await pool.query("DELETE FROM member_xp WHERE guild_id=$1 AND user_id=$2", [i.guildId, i.options.getUser("member", true).id]);else if (["give", "remove"].includes(action)) await pool.query("INSERT INTO member_xp(guild_id,user_id,xp) VALUES($1,$2,GREATEST(0,$3::bigint)) ON CONFLICT(guild_id,user_id) DO UPDATE SET xp=LEAST(1000000000,GREATEST(0,member_xp.xp+$3))", [i.guildId, i.options.getUser("member", true).id, action === "give" ? num("amount") : -num("amount")]);else throw userError("Command unavailable.");
    await pool.query("INSERT INTO audit_events(guild_id,actor_id,action,target_type,target_id,request_id,metadata) VALUES($1,$2,$3,'MEMBER',$4,$5,$6)", [i.guildId, i.user.id, "XP_" + action.toUpperCase(), i.options.getUser("member")?.id ?? null, randomUUID(), JSON.stringify({
      amount: num("amount")
    })]);
    return say("XP updated", "The change was recorded. Previously assigned reward roles are preserved.");
  }
  if (category === "logging") {
    // events command ka kaam yahan hota hai.
    if (action === "events") return say("Supported events", LOG_EVENTS.join("\n"));
    if (["event-enable", "event-disable"].includes(action)) {
      const event = text("event");
      if (!LOG_EVENTS.includes(event)) throw userError("Choose: " + LOG_EVENTS.join(", "));
      return change({
        events: action === "event-enable" ? [...new Set([...c.events, event])] : c.events.filter(e => e !== event)
      });
    }
    // retention command ka kaam yahan hota hai.
    if (action === "retention") return change({
      retentionDays: num("days")
    });
    // clear command ka kaam yahan hota hai.
    if (action === "clear") {
      if (i.options.getBoolean("confirm") !== true) throw userError("Pass confirm:true to clear event logs.");
      const result = await pool.query("DELETE FROM community_events WHERE guild_id=$1", [i.guildId]);
      return say("Logs cleared", result.rowCount + " event rows deleted. Moderation audit records were preserved.");
    }
    const result = await pool.query("SELECT id,action,target_id,metadata,created_at FROM community_events WHERE guild_id=$1 AND ($2::text IS NULL OR target_id=$2) AND ($3::text IS NULL OR action=$3) AND ($4::text IS NULL OR action ILIKE $4) ORDER BY created_at DESC LIMIT 500", [i.guildId, action === "member" ? i.options.getUser("member", true).id : null, action === "action" ? text("name") : null, action === "search" ? "%" + text("query") + "%" : null]);
    // export command ka kaam yahan hota hai.
    if (action === "export") return i.reply({
      files: [new AttachmentBuilder(Buffer.from(JSON.stringify(result.rows, null, 2)), {
        name: "server-events.json"
      })],
      ephemeral: true
    });
    // stats command ka kaam yahan hota hai.
    if (action === "stats") {
      const count = await pool.query("SELECT COUNT(*) AS total FROM community_events WHERE guild_id=$1", [i.guildId]);
      return say("Event log statistics", count.rows[0].total + " stored events.");
    }
    return say("Server events", result.rows.slice(0, 15).map(r => "#" + r.id + " " + r.action + " • " + (r.target_id ?? "server") + " • " + new Date(r.created_at).toISOString()).join("\n") || "No matching events.");
  }
  throw userError("Command unavailable.");
}
