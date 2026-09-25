/* automod ka commands handler. Interaction se input leta hai aur result/reply deta hai. */
import { PermissionFlagsBits } from "discord.js";
import { DEFAULT_GUILD_SETTINGS } from "../../../../shared/src/settings.js";
import { baseEmbed, requirePermission, truncate, userError } from "../../utils/discord.js";
import { buildGroupedCommand } from "../routing/group-builder.js";
async function saveRule(services, guildId, automod, expectedVersion) {
  const result = await services.database.pool.query(`INSERT INTO guild_settings (guild_id,settings)
     VALUES ($1,jsonb_build_object('automod',$2::jsonb))
     ON CONFLICT (guild_id) DO UPDATE
       SET settings=jsonb_set(guild_settings.settings,'{automod}',$2::jsonb,true),
           version=guild_settings.version+1,updated_at=NOW()
       WHERE guild_settings.version=$3
     RETURNING version`, [guildId, JSON.stringify(automod), expectedVersion]);
  services.settingsCache.invalidate(guildId);
  if (!result.rowCount) throw userError("Settings changed while this command ran. Please retry with the latest configuration.");
  try {
    await services.settingsCache.publish?.(guildId, Number(result.rows[0].version));
  } catch {
    console.warn(JSON.stringify({
      level: "warn",
      event: "automod_invalidation_delayed",
      guildId
    }));
  }
}
export const automodCommand = {
  data: buildGroupedCommand("automod"),
  moduleKey: "automod",
  cooldownMs: 2_500,
  commandId: interaction => `automod.${interaction.options.getSubcommand()}`,
  async execute({
    interaction,
    settings,
    services
  }) {
    requirePermission(interaction, PermissionFlagsBits.ManageGuild, "Manage Server");
    const subcommand = interaction.options.getSubcommand();
    let rule = structuredClone(settings.automod);
    // status command ka kaam yahan hota hai.
    if (subcommand === "status") {
      return interaction.reply({
        embeds: [baseEmbed(settings, "AutoMod status", rule.enabled ? "Protection is **enabled**." : "Protection is **disabled**.").addFields({
          name: "Blocked phrases",
          value: String(rule.blockedWords.length),
          inline: true
        }, {
          name: "Links",
          value: rule.blockLinks ? "Blocked" : "Allowed",
          inline: true
        }, {
          name: "Invites",
          value: rule.blockInvites ? "Blocked" : "Allowed",
          inline: true
        }, {
          name: "Caps threshold",
          value: rule.capsPercentage ? `${rule.capsPercentage}%` : "Off",
          inline: true
        }, {
          name: "Mention limit",
          value: rule.maxMentions ? String(rule.maxMentions) : "Off",
          inline: true
        }, {
          name: "Emoji limit", value: rule.maxEmojis ? String(rule.maxEmojis) : "Off", inline: true
        }, {
          name: "Exemptions",
          value: `${rule.exemptRoleIds.length} roles • ${rule.exemptChannelIds.length} channels`,
          inline: true
        })],
        ephemeral: true
      });
    }
    // words command ka kaam yahan hota hai.
    if (subcommand === "words") {
      const lines = rule.blockedWords.slice(0, 100).map((word, index) => `${index + 1}. \`${truncate(word.replace(/`/g, "ˋ"), 70)}\``);
      return interaction.reply({
        embeds: [baseEmbed(settings, `Blocked phrases • ${rule.blockedWords.length}`, lines.join("\n") || "No blocked phrases.")],
        ephemeral: true
      });
    }
    // enable command ka kaam yahan hota hai.
    if(subcommand === "emojis") rule.maxEmojis=interaction.options.getInteger("maximum",true);
    else if (subcommand === "enable") rule.enabled = true;else // disable command ka kaam yahan hota hai.
      if (subcommand === "disable") rule.enabled = false;else // add-word command ka kaam yahan hota hai.
        if (subcommand === "add-word") {
          const phrase = interaction.options.getString("word", true).trim().toLocaleLowerCase("en-IN");
          if (!phrase || phrase.length > 80) throw userError("Phrase must be 1-80 characters.");
          if (rule.blockedWords.some(word => word.toLocaleLowerCase("en-IN") === phrase)) throw userError("That phrase is already blocked.");
          const maximum = await services.commercialCache.limit(settings.plan, "blockedWords", 50);
          if (rule.blockedWords.length >= maximum) throw userError(`This server supports up to ${maximum.toLocaleString("en-IN")} blocked phrases.`);
          rule.blockedWords.push(phrase);
        } else // remove-word command ka kaam yahan hota hai.
          if (subcommand === "remove-word") {
            const phrase = interaction.options.getString("word", true).trim().toLocaleLowerCase("en-IN");
            const before = rule.blockedWords.length;
            rule.blockedWords = rule.blockedWords.filter(word => word.toLocaleLowerCase("en-IN") !== phrase);
            if (before === rule.blockedWords.length) throw userError("That phrase is not in the blocked list.");
          } else // links command ka kaam yahan hota hai.
            if (subcommand === "links") rule.blockLinks = interaction.options.getString("mode", true) === "block";else // invites command ka kaam yahan hota hai.
              if (subcommand === "invites") rule.blockInvites = interaction.options.getString("mode", true) === "block";else // caps command ka kaam yahan hota hai.
                if (subcommand === "caps") rule.capsPercentage = interaction.options.getInteger("percentage", true);else // mentions command ka kaam yahan hota hai.
                  if (subcommand === "mentions") rule.maxMentions = interaction.options.getInteger("maximum", true);else // reset command ka kaam yahan hota hai.
                    if (subcommand === "reset") rule = structuredClone(DEFAULT_GUILD_SETTINGS.automod);else if (["exempt-role", "unexempt-role"].includes(subcommand)) {
                      const role = interaction.options.getRole("role", true);
                      const add = subcommand === "exempt-role";
                      if (add && rule.exemptRoleIds.length >= 100) throw userError("Maximum 100 role exemptions reached.");
                      rule.exemptRoleIds = add ? [...new Set([...rule.exemptRoleIds, role.id])] : rule.exemptRoleIds.filter(id => id !== role.id);
                    } else if (["exempt-channel", "unexempt-channel"].includes(subcommand)) {
                      const channel = interaction.options.getChannel("channel", true);
                      const add = subcommand === "exempt-channel";
                      if (add && rule.exemptChannelIds.length >= 100) throw userError("Maximum 100 channel exemptions reached.");
                      rule.exemptChannelIds = add ? [...new Set([...rule.exemptChannelIds, channel.id])] : rule.exemptChannelIds.filter(id => id !== channel.id);
                    } else throw userError("That AutoMod command is unavailable.");
    await saveRule(services, interaction.guildId, rule, settings.version ?? 0);
    const messages = {
      emojis: rule.maxEmojis ? `Emoji limit set to **${rule.maxEmojis}** per message.` : "Emoji rule disabled.",
      enable: "AutoMod enabled.",
      disable: "AutoMod disabled.",
      "add-word": "Blocked phrase added.",
      "remove-word": "Blocked phrase removed.",
      links: `External links are now **${rule.blockLinks ? "blocked" : "allowed"}**.`,
      invites: `Discord invites are now **${rule.blockInvites ? "blocked" : "allowed"}**.`,
      caps: rule.capsPercentage ? `Caps threshold set to **${rule.capsPercentage}%**.` : "Caps rule disabled.",
      mentions: rule.maxMentions ? `Mention limit set to **${rule.maxMentions}**.` : "Mention rule disabled.",
      reset: "AutoMod reset to safe defaults.",
      "exempt-role": "Role exemption added.",
      "unexempt-role": "Role exemption removed.",
      "exempt-channel": "Channel exemption added.",
      "unexempt-channel": "Channel exemption removed."
    };
    return interaction.reply({
      content: messages[subcommand],
      ephemeral: true
    });
  }
};
