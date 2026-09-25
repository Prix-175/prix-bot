/**
 * Command: /play hangman
 * Kaam: Start hangman; solo or a joinable multiplayer round.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/games/rounds.js
 * Group ke permission/reply checks: bot/src/handlers/shared/interactive-commands.js
 * Naam aur help: shared/src/catalog/interactive.js
 * Arguments/options: shared/src/catalog/interactive.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "games.play-hangman",
  root: "play",
  subcommand: "hangman",
  definition: COMMANDS_BY_ID["games.play-hangman"],
  handlerFile: "bot/src/handlers/games/rounds.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("play").execute(context);
  },
};
