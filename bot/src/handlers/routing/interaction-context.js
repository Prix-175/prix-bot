/* Slash aur prefix replies ko ek jaise handle karta hai. */
export async function safeReply(interaction, payload) {
  if (interaction.deferred || interaction.replied) {
    const data = typeof payload === "string" ? {
      content: payload
    } : {
      ...payload
    };
    delete data.ephemeral;
    delete data.flags;
    return interaction.editReply(data);
  }
  return interaction.reply(payload);
}
export function commandContext({
  interaction,
  settings,
  services,
  requestId
}) {
  return {
    interaction,
    settings,
    services,
    guildId: interaction.guildId,
    userId: interaction.user.id,
    requestId,
    reply: payload => safeReply(interaction, payload)
  };
}
