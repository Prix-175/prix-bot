// /moderation chatpack and !chatpack both use the same checked handler.
import { COMMANDS_BY_ID } from '../../../../shared/src/command-catalog.js';
import { handlersByName } from '../../handlers/groups.js';
export const command = {
  id:'moderation.chatpack', root:'moderation', subcommand:'chatpack',
  definition:COMMANDS_BY_ID['moderation.chatpack'],
  handlerFile:'bot/src/handlers/moderation/commands.js',
  execute(context) { return handlersByName.get('moderation').execute(context); }
};
