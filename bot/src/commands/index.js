// Bot ki 24 categories. Ye file entry points jodti hai, commands chalati nahi.
import { commands as category0 } from "./notes/index.js";
import { commands as category1 } from "./reminders/index.js";
import { commands as category2 } from "./polls/index.js";
import { commands as category3 } from "./suggestions/index.js";
import { commands as category4 } from "./tags/index.js";
import { commands as category5 } from "./welcome/index.js";
import { commands as category6 } from "./levels/index.js";
import { commands as category7 } from "./logging/index.js";
import { commands as category8 } from "./management/index.js";
import { commands as category9 } from "./embeds/index.js";
import { commands as category10 } from "./games/index.js";
import { commands as category11 } from "./economy/index.js";
import { commands as category12 } from "./events/index.js";
import { commands as category13 } from "./productivity/index.js";
import { commands as category14 } from "./profiles/index.js";
import { commands as category15 } from "./knowledge/index.js";
import { commands as category16 } from "./analytics/index.js";
import { commands as category17 } from "./utility/index.js";
import { commands as category18 } from "./information/index.js";
import { commands as category19 } from "./moderation/index.js";
import { commands as category20 } from "./roles/index.js";
import { commands as category21 } from "./tickets/index.js";
import { commands as category22 } from "./automod/index.js";
import { commands as category23 } from "./fun/index.js";

export const commandEntries = [
  ...category0, // Notes
  ...category1, // Reminders
  ...category2, // Polls
  ...category3, // Suggestions
  ...category4, // Tags
  ...category5, // Welcome
  ...category6, // Levels
  ...category7, // Logging
  ...category8, // Server Management
  ...category9, // Embeds & Announcements
  ...category10, // Games & Puzzles
  ...category11, // Economy & Collectibles
  ...category12, // Events & Community
  ...category13, // Productivity & Study
  ...category14, // Profiles & Preferences
  ...category15, // Knowledge & FAQ
  ...category16, // Analytics & Insights
  ...category17, // Utility
  ...category18, // Information
  ...category19, // Moderation
  ...category20, // Roles
  ...category21, // Tickets
  ...category22, // AutoMod
  ...category23, // Fun
];
