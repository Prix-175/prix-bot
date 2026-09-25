/* Community categories ke command names, options aur defaults. */
import { POLL_OPTIONS_MAX_LENGTH } from "../poll-options.js";
export const COMMUNITY_CATEGORIES = [["notes", "Notes", "📝", "Private notes, search and archives."], ["reminders", "Reminders", "⏰", "Persistent reminders and delivery controls."], ["polls", "Polls", "📊", "Community polls with one vote per member."], ["suggestions", "Suggestions", "💡", "Ideas, feedback and staff decisions."], ["tags", "Tags", "📚", "Reusable server answers and snippets."], ["welcome", "Welcome", "👋", "Join messages, banners and join roles."], ["levels", "Levels", "✨", "Chat XP, ranks and role rewards."], ["logging", "Logging", "📋", "Server event history and retention."]];
const s = (name, required = true) => ({
  type: "string",
  name,
  description: name.replaceAll("-", " "),
  required
});
const n = (name, min = 1, max = 1000000, required = true) => ({
  type: "integer",
  name,
  description: name.replaceAll("-", " "),
  required,
  min,
  max
});
const u = (name = "member", required = true) => ({
  type: "user",
  name,
  description: "Server member",
  required
});
const ch = () => ({
  type: "channel",
  name: "channel",
  description: "Destination channel",
  required: true
});
const r = () => ({
  type: "role",
  name: "role",
  description: "Server role",
  required: true
});
const b = () => ({
  type: "boolean",
  name: "enabled",
  description: "Enable or disable",
  required: true
});
const id = () => ({...s("id"),description:"Entry number, for example #1"});
const pollOptions = () => ({
  ...s("options"),
  description: "2–10 choices: Yes,No or Y,N; commas or | separate multiword choices",
  minLength: 1,
  maxLength: POLL_OPTIONS_MAX_LENGTH
});
const rows = {
  notes: [["add", "Save a private note.", [s("title"), s("text")]], ["show", "Read one of your notes.", [id()]], ["list", "List your active notes.", []], ["edit", "Replace note text.", [id(), s("text")]], ["delete", "Permanently delete your note.", [id()]], ["pin", "Pin your note.", [id()]], ["unpin", "Unpin your note.", [id()]], ["search", "Search your note titles and text.", [s("query")]], ["rename", "Rename your note.", [id(), s("title")]], ["append", "Append text to your note.", [id(), s("text")]], ["archive", "Archive your note.", [id()]], ["restore", "Restore an archived note.", [id()]], ["archived", "List your archived notes.", []], ["export", "Download your notes as JSON.", []], ["stats", "Count your notes and archives.", []]],
  reminders: [["channel", "Choose a channel for your reminder.", [id(), ch()]], ["add", "Schedule a reminder in this server channel.", [n("minutes", 1, 525600), s("text")]], ["list", "List your pending reminders.", []], ["show", "View one reminder.", [id()]], ["edit", "Change reminder text.", [id(), s("text")]], ["cancel", "Cancel a pending reminder.", [id()]], ["pause", "Pause a reminder.", [id()]], ["resume", "Resume a paused reminder in one minute.", [id()]], ["snooze", "Delay a reminder by minutes.", [id(), n("minutes", 1, 525600)]], ["reschedule", "Set minutes from now.", [id(), n("minutes", 1, 525600)]], ["completed", "List delivered or failed reminders.", []], ["delete", "Delete your reminder.", [id()]], ["clear", "Delete your completed reminders.", []], ["search", "Search your reminders.", [s("query")]], ["stats", "Count reminders by status.", []], ["timezone", "Show the server display timezone.", []]],
  polls: [["create", "Create a poll with short or long options; separate choices with commas.", [s("question"), pollOptions()]], ["vote", "Vote for an option number.", [id(), n("choice", 1, 10)]], ["unvote", "Remove your vote.", [id()]], ["results", "Show vote totals.", [id()]], ["list", "List open polls.", []], ["close", "Close your poll or a poll you moderate.", [id()]], ["reopen", "Reopen a poll.", [id()]], ["delete", "Delete your poll.", [id()]], ["question", "Change a poll question.", [id(), s("text")]], ["options", "Replace options before anyone votes.", [id(), pollOptions()]], ["anonymous", "Hide voter identities in results.", [id()]], ["public", "Publish totals; votes stay anonymous.", [id()]], ["my", "List polls you created.", []], ["info", "Show poll settings and creator.", [id()]], ["export", "Download poll totals as JSON.", [id()]]],
  suggestions: [["submit", "Submit a server suggestion.", [s("text")]], ["view", "View an idea and its score.", [id()]], ["list", "List recent suggestions.", []], ["vote", "Vote yes (1) or no (2).", [id(), n("choice", 1, 2)]], ["unvote", "Remove your vote.", [id()]], ["approve", "Approve a suggestion.", [id(), s("reason", false)], "Manage Server"], ["reject", "Reject a suggestion.", [id(), s("reason", false)], "Manage Server"], ["implement", "Mark a suggestion implemented.", [id(), s("reason", false)], "Manage Server"], ["edit", "Edit your pending suggestion.", [id(), s("text")]], ["withdraw", "Withdraw your pending suggestion.", [id()]], ["comment", "Add feedback to a suggestion.", [id(), s("text")]], ["comments", "Read recent feedback.", [id()]], ["status", "List ideas with a chosen status.", [s("state")]], ["stats", "Count ideas by status.", []], ["export", "Download recent suggestions.", [], "Manage Server"]],
  tags: [["create", "Create a reusable answer.", [s("name"), s("text")]], ["get", "Read a tag by name.", [s("name")]], ["list", "List server tags.", []], ["edit", "Edit a tag you own.", [s("name"), s("text")]], ["delete", "Delete a tag you own.", [s("name")]], ["rename", "Rename your tag.", [s("name"), s("new-name")]], ["search", "Search server tags.", [s("query")]], ["info", "Show tag ownership and dates.", [s("name")]], ["raw", "Download the literal tag text.", [s("name")]], ["random", "Read a random tag.", []], ["clone", "Copy a tag to a new name.", [s("name"), s("new-name")]], ["transfer", "Transfer your tag to a member.", [s("name"), u()]], ["lock", "Prevent owner edits to a tag.", [s("name")], "Manage Server"], ["unlock", "Allow tag owner edits again.", [s("name")], "Manage Server"], ["stats", "Count server tags.", []]],
  welcome: [["status", "Show welcome settings.", []], ["enable", "Enable join messages.", []], ["disable", "Disable join messages.", []], ["channel", "Set the welcome channel.", [ch()]], ["message", "Set text with {{user}} and {{server}}.", [s("text")]], ["banner", "Set an HTTPS banner URL.", [s("url")]], ["color", "Set a six-digit HEX accent.", [s("hex")]], ["preview", "Preview your welcome message privately.", []], ["test", "Send one welcome test to the configured channel.", []], ["dm", "Enable or disable welcome DMs.", [b()]], ["join-role", "Add an automatic join role.", [r()]], ["remove-role", "Remove an automatic join role.", [r()]], ["joins", "Show recorded recent joins.", []], ["reset", "Disable and reset welcome settings.", []], ["variables", "Show supported message variables.", []]].map(row => [...row.slice(0, 3), "Manage Server"]),
  levels: [["rank", "Show a member rank and XP.", [u("member", false)]], ["leaderboard", "Show the top 15 members.", []], ["profile", "Show your XP progress.", []], ["enable", "Enable chat XP.", [], "Manage Server"], ["disable", "Disable chat XP.", [], "Manage Server"], ["channel", "Set the level announcement channel.", [ch()], "Manage Server"], ["xp-rate", "Set XP per eligible message.", [n("amount", 1, 100)], "Manage Server"], ["cooldown", "Set seconds between XP awards.", [n("seconds", 10, 3600)], "Manage Server"], ["reset", "Reset all XP after explicit confirmation.", [{
    type: "boolean",
    name: "confirm",
    description: "Confirm XP reset",
    required: true
  }], "Manage Server"], ["reset-user", "Reset one member XP.", [u()], "Manage Server"], ["give", "Grant XP with an audit record.", [u(), n("amount")], "Manage Server"], ["remove", "Remove XP with an audit record.", [u(), n("amount")], "Manage Server"], ["rewards", "List level role rewards.", []], ["reward-add", "Add a role reward at a level.", [n("level", 1, 1000), r()], "Manage Server"], ["reward-remove", "Remove a level reward.", [n("level", 1, 1000)], "Manage Server"]],
  logging: [["status", "Show event logging settings.", []], ["enable", "Enable selected event logging.", []], ["disable", "Disable event logging.", []], ["channel", "Set an event notification channel.", [ch()]], ["events", "List supported events.", []], ["event-enable", "Enable one supported event.", [s("event")]], ["event-disable", "Disable one event.", [s("event")]], ["recent", "Show 15 recent events.", []], ["search", "Search event action names.", [s("query")]], ["member", "Show events for one member.", [u()]], ["action", "Show events for an exact action.", [s("name")]], ["stats", "Count stored events.", []], ["export", "Download the latest 500 event records.", []], ["retention", "Set event retention days.", [n("days", 1, 365)]], ["clear", "Clear event logs after confirmation.", [{
    type: "boolean",
    name: "confirm",
    description: "Confirm event log deletion",
    required: true
  }]]].map(row => [...row.slice(0, 3), "Manage Server"])
};
export const COMMUNITY_OPTIONS = Object.fromEntries(Object.entries(rows).flatMap(([category, entries]) => entries.map(([name,, options]) => [category + "." + name, options])));
export const COMMUNITY_DEFINITIONS = Object.fromEntries(Object.entries(rows).map(([category, entries]) => [category, entries.map(([name, summary, options, permission = "Everyone"]) => [name, summary, "/" + category + " " + name + options.map(o => " " + o.name + ":<" + (o.type === "user" ? "@member" : o.type === "role" ? "@role" : o.type === "channel" ? "#channel" : o.name) + ">").join(""), permission, "FREE"])]));
export const COMMUNITY_DEFAULTS = {
  welcome: {
    enabled: false,
    channelId: "",
    message: "Welcome {{user}} to {{server}}!",
    banner: "",
    color: "#7955ef",
    dm: false,
    roleIds: []
  },
  levels: {
    enabled: false,
    channelId: "",
    xpRate: 10,
    cooldown: 60,
    rewards: []
  },
  logging: {
    enabled: false,
    channelId: "",
    events: ["member_join", "member_leave", "role_create", "role_delete"],
    retentionDays: 30
  }
};
export const LOG_EVENTS = ["member_join", "member_leave", "role_create", "role_delete", "channel_create", "channel_delete", "message_delete"];
