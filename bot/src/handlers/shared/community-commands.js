import { recordRef } from "../../services/records.js";
/* Notes, reminders, polls, suggestions aur tags ka common record code. category aur action se kaam choose hota hai. */
import { destination } from "../../utils/record-helpers.js";
import { parsePollOptions } from "../../../../shared/src/poll-options.js";
import { AttachmentBuilder, PermissionFlagsBits } from "discord.js";
import { COMMUNITY_CATEGORIES } from "../../../../shared/src/catalog/community.js";
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { buildGroupedCommand } from "../routing/group-builder.js";
import { baseEmbed, userError } from "../../utils/discord.js";
import { withRecords, createRecord, findRecord, updateRecord } from "../../services/records.js";
import { executeCommunityConfig } from "./community-settings.js";
const upload = (value, name) => ({
  files: [new AttachmentBuilder(Buffer.from(JSON.stringify(value, null, 2)), {
    name: name + ".json"
  })],
  ephemeral: true
});
const staff = i => i.memberPermissions?.has(PermissionFlagsBits.ManageGuild);
function canEdit(row, i) {
  if (row.owner_id !== i.user.id && !staff(i)) throw userError("Only the creator or a server manager can edit this entry.");
  if (row.data.locked && !staff(i)) throw userError("This entry is locked by a server manager.");
}
function choices(text) {
  try {
    return parsePollOptions(text);
  } catch (error) {
    throw userError(error.message);
  }
}
const lines = rows => rows.map(r => "**" + r.title + "** • " + r.state + "\n" + r.body.slice(0, 100) + "\nID: " + recordRef(r)).join("\n\n") || "No entries yet.";
export const communityCommands = COMMUNITY_CATEGORIES.map(([category]) => ({
  data: buildGroupedCommand(category),
  moduleKey: category,
  cooldownMs: 5000,
  commandId: i => category + "." + i.options.getSubcommand(),
  async execute(context) {
    const {
        interaction: i,
        settings,
        services
      } = context,
      action = i.options.getSubcommand(),
      definition = COMMANDS_BY_ID[category + "." + action];
    if (definition.permission === "Manage Server" && !staff(i)) throw userError("You need Manage Server.");
    if (["welcome", "levels", "logging"].includes(category)) return executeCommunityConfig(category, context);
    let resolvedRecordId;
    const output = await withRecords(services.database.pool, i.guildId, category, async db => {
      const text = name => i.options.getString(name),
        num = name => i.options.getInteger(name),
        owner = i.user.id,
        guild = i.guildId;
      const say = (title, description) => ({
        embeds: [baseEmbed(settings, title, description)],
        ephemeral: category === "notes"
      });
      const privateCategory = ["notes", "reminders"].includes(category);
      if (category === "reminders" && action === "timezone") return say("Reminder timezone", settings.timezone + " • durations are measured from now.");
      if (["list", "my", "search", "archived", "completed", "status", "stats", "export", "random"].includes(action) && !(category === "polls" && action === "export")) {
        const filter = action === "archived" ? "archived" : action === "completed" ? "completed" : action === "status" ? text("state") : null;
        const result = await db.query("SELECT * FROM community_records WHERE guild_id=$1 AND category=$2 AND ($3::text IS NULL OR owner_id=$3) AND ($4::text IS NULL OR state=$4 OR ($4='completed' AND state IN ('delivered','failed','cancelled'))) AND ($5::text IS NULL OR title ILIKE $5 OR body ILIKE $5) ORDER BY COALESCE((data->>'pinned')::boolean,FALSE) DESC,created_at DESC LIMIT 1000", [guild, category, privateCategory || action === "my" ? owner : null, filter, action === "search" ? "%" + text("query") + "%" : null]);
        const rows = result.rows;
        // export command ka kaam yahan hota hai.
        if (action === "export") return upload(rows, category + "-export");
        // stats command ka kaam yahan hota hai.
        if (action === "stats") {
          const counts = {};
          for (const row of rows) counts[row.state] = (counts[row.state] ?? 0) + 1;
          return say(category + " statistics", Object.entries(counts).map(([k, v]) => k + ": " + v).join("\n") || "No entries.");
        }
        // random command ka kaam yahan hota hai.
        if (action === "random") {
          if (!rows.length) throw userError("No tags yet.");
          const row = rows[Math.floor(Math.random() * rows.length)];
          return say(row.title, row.body);
        }
        return say(category + " • " + rows.length + " entry/entries", lines(rows.filter(r => action !== "list" || !privateCategory || r.state === "active" || category === "reminders" && r.state === "paused").slice(0, 15)));
      }
      if (category === "reminders" && action === "clear") {
        const result = await db.query("DELETE FROM community_records WHERE guild_id=$1 AND category='reminders' AND owner_id=$2 AND state IN ('delivered','failed','cancelled')", [guild, owner]);
        return say("Reminders cleared", String(result.rowCount) + " completed entries removed.");
      }
      if (category === "notes" && action === "add" || category === "reminders" && action === "add" || category === "tags" && action === "create" || category === "polls" && action === "create" || category === "suggestions" && action === "submit") {
        const title = category === "polls" ? text("question") : category === "tags" ? text("name") : category === "notes" ? text("title") : category === "reminders" ? "Reminder" : "Suggestion";
        const row = await createRecord(db, {
          guild,
          category,
          owner,
          title,
          body: text("text") ?? "",
          due: category === "reminders" ? new Date(Date.now() + num("minutes") * 60000) : null,
          data: category === "polls" ? {
            options: choices(text("options")),
            anonymous: true
          } : category === "suggestions" ? {
            options: ["Yes", "No"]
          } : category === "reminders" ? {channelId: destination(i, i.channel).id} : {},
          limit: category === "reminders" ? 100 : 1000
        });
        if (category === "polls") return say(row.title, row.data.options.map((value, index) => `${index + 1}. ${value}`).join("\n") + `\n\nVote: \`${settings.prefix}polls vote id:${recordRef(row)} choice:1\`\nSlash: \`/polls vote\` • ID: ${recordRef(row)}`);
        return say("Created • " + row.title, (row.due_at ? "Due: <t:" + Math.floor(new Date(row.due_at).getTime() / 1000) + ":R>\n" : "") + row.body + "\nID: " + recordRef(row));
      }
      const row = await findRecord(db, guild, category, category === "tags" ? text("name") : text("id"), owner);
      resolvedRecordId=row.id;
      if(category === "reminders" && row.state === "processing") throw userError("This reminder is being delivered. Try again shortly.");
      if(category === "reminders" && action === "channel") {
        const channel=destination(i,i.options.getChannel("channel"));
        await updateRecord(db,row,{data:{channelId:channel.id}});
        return say("Reminder channel updated",`${recordRef(row)} will use <#${channel.id}>. Reschedule it when ready.`);
      }
      if (["show", "get", "view", "info", "results", "export", "raw", "comments"].includes(action)) {
        // raw command ka kaam yahan hota hai.
        if (action === "raw") return {
          files: [new AttachmentBuilder(Buffer.from(row.body), {
            name: "tag.txt"
          })],
          ephemeral: true
        };
        // comments command ka kaam yahan hota hai.
        if (action === "comments") {
          const comments = await db.query("SELECT user_id,body FROM community_comments WHERE record_id=$1 ORDER BY created_at DESC LIMIT 15", [row.id]);
          return say("Suggestion feedback", comments.rows.map(r => "<@" + r.user_id + ">: " + r.body).join("\n") || "No comments.");
        }
        const votes = await db.query("SELECT choice,COUNT(*)::int AS total FROM community_votes WHERE record_id=$1 GROUP BY choice ORDER BY choice", [row.id]);
        const totals = (row.data.options ?? []).map((option, index) => index + 1 + ". " + option + " — " + (votes.rows.find(v => v.choice === index + 1)?.total ?? 0));
        // export command ka kaam yahan hota hai.
        if (action === "export") return upload({
          id: row.id,
          question: row.title,
          state: row.state,
          totals
        }, "poll-results");
        return say(row.title, row.body + "\n" + totals.join("\n") + "\nStatus: " + row.state + "\nID: " + recordRef(row) + (row.due_at ? "\nDue: <t:" + Math.floor(new Date(row.due_at).getTime() / 1000) + ":R>" : ""));
      }
      if (["vote", "unvote"].includes(action)) {
        if (row.state !== "active") throw userError("Voting is closed.");
        // unvote command ka kaam yahan hota hai.
        if (action === "unvote") await db.query("DELETE FROM community_votes WHERE record_id=$1 AND user_id=$2", [row.id, owner]);else {
          const choice = num("choice");
          if (choice > (row.data.options?.length ?? 0)) throw userError("Choose an available option number.");
          await db.query("INSERT INTO community_votes(record_id,user_id,choice) VALUES($1,$2,$3) ON CONFLICT(record_id,user_id) DO UPDATE SET choice=EXCLUDED.choice", [row.id, owner, choice]);
        }
        return say("Vote updated", action === "unvote" ? "Your vote was removed." : "Your vote was saved.");
      }
      // comment command ka kaam yahan hota hai.
      if (action === "comment") {
        if (row.state !== "active") throw userError("Comments are closed.");
        const count = await db.query("SELECT COUNT(*)::int AS total FROM community_comments WHERE record_id=$1", [row.id]);
        if (count.rows[0].total >= 100) throw userError("This idea has reached 100 comments.");
        await db.query("INSERT INTO community_comments(record_id,user_id,body) VALUES($1,$2,$3)", [row.id, owner, text("text").slice(0, 500)]);
        return say("Comment added", "Your feedback was saved.");
      }
      canEdit(row, i);
      if (category === "suggestions" && ["edit", "withdraw"].includes(action) && row.state !== "active") throw userError("Only pending suggestions can be edited or withdrawn.");
      if (["delete", "withdraw"].includes(action)) {
        // delete command ka kaam yahan hota hai.
        if (action === "delete") await db.query("DELETE FROM community_records WHERE id=$1", [row.id]);else await updateRecord(db, row, {
          state: "withdrawn"
        });
        return say("Entry " + (action === "delete" ? "deleted" : "withdrawn"), recordRef(row));
      }
      const changes = {};
      // edit command ka kaam yahan hota hai.
      if (action === "edit") changes.body = text("text");else // rename command ka kaam yahan hota hai.
        if (action === "rename") changes.title = text(category === "tags" ? "new-name" : "title").slice(0, 200);else // append command ka kaam yahan hota hai.
          if (action === "append") {
            if ((row.body + "\n" + text("text")).length > 3500) throw userError("Notes can contain at most 3,500 characters.");
            changes.body = row.body + "\n" + text("text");
          } else if (["pin", "unpin", "lock", "unlock"].includes(action)) changes.data = action === "pin" || action === "unpin" ? {
            pinned: action === "pin"
          } : {
            locked: action === "lock"
          };else // archive command ka kaam yahan hota hai.
            if (action === "archive") changes.state = "archived";else // restore command ka kaam yahan hota hai.
              if (action === "restore") changes.state = "active";else if (["cancel", "pause"].includes(action)) changes.state = action === "cancel" ? "cancelled" : "paused";else if (["resume", "snooze", "reschedule"].includes(action)) {
                changes.state = "active";
                changes.due_at = new Date((action === "snooze" ? Math.max(Date.now(), new Date(row.due_at).getTime()) : Date.now()) + (num("minutes") ?? 1) * 60000);
                changes.data = {
                  deliveryError: null,
                  ...(category === "reminders" && !row.data.channelId ? {channelId: destination(i, i.channel).id} : {})
                };
              } else // close command ka kaam yahan hota hai.
                if (action === "close") changes.state = "closed";else // reopen command ka kaam yahan hota hai.
                  if (action === "reopen") changes.state = "active";else // question command ka kaam yahan hota hai.
                    if (action === "question") changes.title = text("text").slice(0, 200);else // options command ka kaam yahan hota hai.
                      if (action === "options") {
                        const count = await db.query("SELECT COUNT(*)::int AS total FROM community_votes WHERE record_id=$1", [row.id]);
                        if (count.rows[0].total) throw userError("Options cannot change after votes have been cast.");
                        changes.data = {
                          options: choices(text("options"))
                        };
                      } else if (["anonymous", "public"].includes(action)) changes.data = {
                        anonymous: true,
                        totalsPublic: action === "public"
                      };else if (["approve", "reject", "implement"].includes(action)) {
                        changes.state = {
                          approve: "approved",
                          reject: "rejected",
                          implement: "implemented"
                        }[action];
                        changes.data = {
                          staffReason: text("reason") || "No reason supplied",
                          decidedBy: owner
                        };
                      } else // transfer command ka kaam yahan hota hai.
                        if (action === "transfer") changes.owner_id = i.options.getUser("member", true).id;else // clone command ka kaam yahan hota hai.
                          if (action === "clone") {
                            const copy = await createRecord(db, {
                              guild,
                              category,
                              owner,
                              title: text("new-name"),
                              body: row.body
                            });
                            return say("Tag copied", copy.title);
                          } else throw userError("Command unavailable.");
      await updateRecord(db, row, changes);
      return say("Updated • " + row.title, "Changes saved.\nID: " + recordRef(row));
    });
    if (category === "polls" && action === "public") {
      if (!i.channel?.isTextBased() || !i.channel.permissionsFor(i.member)?.has(PermissionFlagsBits.SendMessages)) throw userError("You need permission to send poll results here.");
      const record = await services.database.pool.query("SELECT title,data FROM community_records WHERE id=$1 AND guild_id=$2 AND category=\'polls\'", [resolvedRecordId, i.guildId]);
      const votes = await services.database.pool.query("SELECT choice,COUNT(*)::int AS total FROM community_votes WHERE record_id=$1 GROUP BY choice", [resolvedRecordId]);
      if (record.rowCount) await i.channel.send({
        embeds: [baseEmbed(settings, record.rows[0].title, record.rows[0].data.options.map((s, n) => n + 1 + ". " + s + " — " + (votes.rows.find(v => v.choice === n + 1)?.total ?? 0)).join("\n"))],
        allowedMentions: {
          parse: []
        }
      });
    }
    return i.reply(output);
  }
}));
