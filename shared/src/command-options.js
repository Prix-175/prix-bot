import {DAY22_OPTIONS} from "./catalog/day22.js";
/* Commands ke arguments, required fields aur input limits. */
import { DAY10_OPTIONS } from "./catalog/extras.js";
import { DAY9_OPTIONS } from "./catalog/interactive.js";
import { DAY7_OPTIONS } from "./catalog/panels-and-records.js";
import { EXTENDED_OPTIONS } from "./catalog/modules.js";
import { COMMUNITY_OPTIONS } from "./catalog/community.js";
const option = (type, name, description, required = true, extra = {}) => ({
  type,
  name,
  description,
  required,
  ...extra
});
const text = (name, description, required = true, extra) => option("string", name, description, required, extra);
const integer = (name, description, required = true, extra) => option("integer", name, description, required, extra);
const number = (name, description, required = true, extra) => option("number", name, description, required, extra);
const user = (name = "member", description = "Server member", required = true) => option("user", name, description, required);
const role = (name = "role", description = "Server role", required = true) => option("role", name, description, required);
const channel = (name = "channel", description = "Server channel", required = true) => option("channel", name, description, required);
const bool = (name, description, required = true) => option("boolean", name, description, required);
// Commands are looked up by their string ID in both help and command registration.
/** @type {Record<string, import("./command-types").CommandOption[]>} */
export const COMMAND_OPTIONS = {
  ...DAY22_OPTIONS,
  "moderation.chatpack": [text("action", "Start or stop this server's message pack", false, {choices:["start","stop"]}), text("text", "Message text (required to start; mentions will not notify)", false, {maxLength:500}), integer("count", "Number of messages, maximum 5", false, {min:1,max:5}), integer("interval", "Seconds between messages, minimum 5", false, {min:5,max:30})],
  ...DAY10_OPTIONS,
  "roles.permissions": [{
    type: "role",
    name: "role",
    description: "Role to edit",
    required: true
  }, {
    type: "string",
    name: "permissions",
    description: "Comma-separated permissions, preset or none",
    required: true
  }, {
    type: "string",
    name: "action",
    description: "How to apply permissions",
    required: false,
    choices: ["add", "remove", "set"]
  }],
  ...DAY9_OPTIONS,
  ...DAY7_OPTIONS,
  ...COMMUNITY_OPTIONS,
  ...EXTENDED_OPTIONS,
  "utility.choose": [text("choices", "Comma-separated choices")],
  "utility.roll": [integer("sides", "Sides per die (2-1,000,000)", false, {
    min: 2,
    max: 1_000_000
  }), integer("dice", "Number of dice (1-20)", false, {
    min: 1,
    max: 20
  })],
  "utility.random": [integer("minimum", "Smallest whole number"), integer("maximum", "Largest whole number")],
  "utility.timestamp": [text("date", "Date as YYYY-MM-DD HH:mm (India time) or ISO")],
  "utility.calculate": [text("expression", "Arithmetic using + - * / % and parentheses")],
  "utility.color": [text("hex", "Six-digit HEX colour such as #ff496f")],
  "utility.reverse": [text("text", "Text to reverse")],
  "utility.uppercase": [text("text", "Text to convert")],
  "utility.lowercase": [text("text", "Text to convert")],
  "utility.length": [text("text", "Text to inspect")],
  "utility.wordcount": [text("text", "Text to inspect")],
  "utility.percent": [number("percentage", "Percentage value"), number("number", "Base number")],
  "utility.convert": [number("value", "Value to convert"), text("from", "Source distance unit", true, {
    choices: ["mm", "cm", "m", "km", "in", "ft", "mi"]
  }), text("to", "Destination distance unit", true, {
    choices: ["mm", "cm", "m", "km", "in", "ft", "mi"]
  })],
  "utility.format-number": [number("number", "Number to format")],
  "information.user": [user("member", "Member to inspect", false)],
  "information.avatar": [user("member", "Member whose avatar to show", false)],
  "information.role": [role()],
  "information.channel": [channel()],
  "information.permissions": [user("member", "Member to inspect", false)],
  "information.snowflake": [text("id", "A 17-20 digit Discord ID")],
  "information.emoji": [text("emoji", "Custom or Unicode emoji")],
  "moderation.warn": [user(), text("reason", "Why the warning is being added", false)],
  "moderation.warnings": [user()],
  "moderation.clear-warnings": [user(), text("reason", "Why warnings are being cleared", false), bool("confirm", "Confirm this high-impact action", false)],
  "moderation.timeout": [user(), integer("minutes", "Timeout length in minutes", true, {
    min: 1,
    max: 40_320
  }), text("reason", "Reason for timeout", false)],
  "moderation.untimeout": [user(), text("reason", "Reason for removing timeout", false)],
  "moderation.kick": [user(), text("reason", "Reason for kick", false), bool("confirm", "Confirm this high-impact action", false)],
  "moderation.ban": [user(), text("reason", "Reason for ban", false), integer("delete-days", "Delete recent message days (0-7)", false, {
    min: 0,
    max: 7
  }), bool("confirm", "Confirm this high-impact action", false)],
  "moderation.unban": [text("user-id", "ID of banned user"), text("reason", "Reason for unban", false)],
  "moderation.purge": [integer("amount", "Messages to delete (1-100)", true, {
    min: 1,
    max: 100
  }), user("member", "Only delete messages by this member", false), bool("confirm", "Confirm deletion of 50+ messages", false)],
  "moderation.slowmode": [integer("seconds", "Slowmode seconds (0-21600)", true, {
    min: 0,
    max: 21_600
  })],
  "moderation.lock": [text("reason", "Reason for locking", false)],
  "moderation.nickname": [user(), text("name", "New nickname; leave blank to reset", false)],
  "moderation.case": [integer("id", "Audit case ID", true, {
    min: 1
  })],
  "roles.add": [user(), role()],
  "roles.remove": [user(), role()],
  "roles.toggle": [user(), role()],
  "roles.info": [role()],
  "roles.create": [text("name", "New role name"), text("color", "HEX colour such as #ff496f", false), text("permissions", "Comma-separated permission names or member/moderator preset", false)],
  "roles.delete": [role()],
  "roles.rename": [role(), text("name", "New role name")],
  "roles.color": [role(), text("hex", "Six-digit HEX colour")],
  "roles.members": [role()],
  "roles.hoist": [role(), bool("enabled", "Display role separately")],
  "roles.mentionable": [role(), bool("enabled", "Allow anyone to mention role")],
  "roles.copy": [role(), text("name", "Name for copied role", false)],
  "roles.compare": [role("first", "First role"), role("second", "Second role")],
  "roles.highest": [user("member", "Member to inspect", false)],
  "tickets.open": [text("subject", "Short support topic")],
  "tickets.close": [text("reason", "Reason for closing", false)],
  "tickets.add": [user()],
  "tickets.remove": [user()],
  "tickets.rename": [text("name", "New ticket channel name")],
  "tickets.priority": [text("level", "Ticket priority", true, {
    choices: ["low", "normal", "high", "urgent"]
  })],
  "tickets.subject": [text("text", "New ticket subject")],
  "automod.add-word": [text("word", "Word or phrase to block")],
  "automod.remove-word": [text("word", "Word or phrase to remove")],
  "automod.links": [text("mode", "Whether links are allowed", true, {
    choices: ["allow", "block"]
  })],
  "automod.invites": [text("mode", "Whether Discord invites are allowed", true, {
    choices: ["allow", "block"]
  })],
  "automod.caps": [integer("percentage", "Uppercase threshold; 0 disables", true, {
    min: 0,
    max: 100
  })],
  "automod.mentions": [integer("maximum", "Mention limit; 0 disables", true, {
    min: 0,
    max: 50
  })],
  "automod.exempt-role": [role()],
  "automod.unexempt-role": [role()],
  "automod.exempt-channel": [channel()],
  "automod.unexempt-channel": [channel()],
  "fun.dice": [integer("sides", "Sides on the virtual die", false, {
    min: 2,
    max: 1_000_000
  })],
  "fun.rps": [text("choice", "Rock, paper or scissors", true, {
    choices: ["rock", "paper", "scissors"]
  })],
  "fun.shuffle": [text("items", "Comma-separated items")],
  "fun.magic8": [text("question", "A lighthearted yes-or-no question")],
  "fun.math": [text("difficulty", "Challenge difficulty", false, {
    choices: ["easy", "medium", "hard"]
  })],
  "fun.number": [integer("guess", "Your guess from 1 to 10", true, {
    min: 1,
    max: 10
  })],
  "fun.rate": [text("thing", "An object or idea, never a person")],
  "fun.odd-even": [text("choice", "Odd or even", true, {
    choices: ["odd", "even"]
  }), integer("number", "Pick a whole number from 1 to 10", true, {
    min: 1,
    max: 10
  })],
  "fun.teams": [text("members", "Comma-separated names"), integer("teams", "Number of teams", true, {
    min: 2,
    max: 10
  })]
};
