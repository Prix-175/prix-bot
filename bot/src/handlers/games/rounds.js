/* games ka rounds handler. Interaction se input leta hai aur result/reply deta hai. */
import { gameButtons } from "./buttons.js";
import { randomInt, randomUUID } from 'node:crypto';
import { state, saveState, say } from '../../utils/content-helpers.js';
import { effectiveOverrides, policyFor } from '../../../../shared/src/command-policy.js';
import { userError } from '../../utils/discord.js';
export const GAME_KINDS = ['trivia', 'word', 'number', 'xo', 'rps', 'flag', 'fast-word', 'fast-sentence', 'hangman', 'first-type', 'first-tap'];
const WORDS = ['galaxy', 'lantern', 'compass', 'nebula', 'keyboard', 'forest', 'crystal', 'planet', 'rocket', 'puzzle', 'orbit', 'comet'];
const QUIZ = [['Which planet is known as the Red Planet?', 'mars'], ['How many sides does a hexagon have?', '6'], ['What is the chemical symbol for oxygen?', 'o'], ['Which ocean is largest?', 'pacific'], ['How many bits make one byte?', '8'], ['What does CPU stand for?', 'central processing unit'], ['What is the square root of 144?', '12'], ['What is the capital of Japan?', 'tokyo'], ['Which gas do plants absorb for photosynthesis?', 'carbon dioxide'], ['What is H2O commonly called?', 'water']];
const FLAGS = [['🇮🇳', 'india'], ['🇯🇵', 'japan'], ['🇨🇦', 'canada'], ['🇧🇷', 'brazil'], ['🇫🇷', 'france'], ['🇩🇪', 'germany'], ['🇦🇺', 'australia'], ['🇮🇹', 'italy'], ['🇲🇽', 'mexico'], ['🇳🇿', 'new zealand']];
export const normalize = v => String(v ?? '').normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
export function winner(b) {
  for (const [a, c, d] of [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  return b.every(Boolean) ? 'draw' : null;
}
export function botMove(board) {
  for (const mark of ['O', 'X']) for (let n = 0; n < 9; n++) if (!board[n]) {
    const c = [...board];
    c[n] = mark;
    if (winner(c) === mark) return n;
  }
  return [4, 0, 2, 6, 8, 1, 3, 5, 7].find(n => !board[n]);
}
export function newRound(kind, mode, user, now = Date.now()) {
  const word = WORDS[randomInt(WORDS.length)],
    r = {
      id: randomUUID(),
      kind,
      mode,
      owner: user,
      players: [user],
      created: now,
      expires: now + 600000,
      ready: now + 3000,
      done: false,
      attempts: {},
      guessed: [],
      choices: {},
      board: Array(9).fill(null),
      turn: 0,
      hinted: false
    };
  if (kind === 'trivia') {
    const q = QUIZ[randomInt(QUIZ.length)];
    [r.prompt, r.answer] = q;
  } else if (kind === 'flag') {
    const q = FLAGS[randomInt(FLAGS.length)];
    r.prompt = 'Name this country: ' + q[0];
    r.answer = q[1];
  } else if (['word', 'hangman'].includes(kind)) {
    r.answer = word;
    r.prompt = 'Guess the word: ' + word.length + ' letters. Use /play letter or /play answer.';
  } else if (kind === 'number') {
    r.answer = String(randomInt(1, 101));
    r.prompt = 'Guess a number from 1 to 100. Higher/lower clues after each attempt.';
  } else if (['fast-word', 'first-type'].includes(kind)) {
    r.answer = word;
    r.prompt = 'Type exactly: ' + word;
  } else if (kind === 'fast-sentence') {
    r.answer = 'The bright comet travels beyond the quiet planet.';
    r.prompt = 'Type exactly: ' + r.answer;
  } else if (kind === 'xo') r.prompt = 'X goes first. Squares 1–9. /play move square:5';else if (kind === 'rps') {
    r.prompt = 'Choose using /play choose. Multiplayer moves must use slash commands.';
    if (mode === 'single') r.botChoice = ['rock', 'paper', 'scissors'][randomInt(3)];
  } else r.prompt = 'First accepted /play tap after the start timestamp wins.';
  return r;
}
export function roundText(r) {
  const board = r.kind === 'xo' ? '\n' + [0, 3, 6].map(start => r.board.slice(start, start + 3).map((v, n) => v || String(start + n + 1)).join(' | ')).join('\n') : '';
  const mask = ['hangman', 'word'].includes(r.kind) ? '\n' + [...r.answer].map(c => r.guessed.includes(c) ? c : '_').join(' ') + `\nGuessed: ${r.guessed.join(', ') || 'none'}` : '';
  return `${r.prompt}${board}${mask}\n${r.mode} • ${r.players.map(id => '<@' + id + '>').join(' / ')}\n${r.done ? 'Round ended.' : `Starts <t:${Math.ceil(r.ready / 1000)}:R> • expires <t:${Math.floor(r.expires / 1000)}:R>. ${r.mode === 'multi' ? 'Join: /play join' : ''}`}`;
}
export async function game(context, db) {
  const {
      interaction: i,
      settings,
      services
    } = context,
    a = i.options.getSubcommand(),
    guild = i.guildId,
    user = i.user.id,
    channel = i.channelId;
  const holder = await state(db, guild, channel, 'arcade'),
    save = () => saveState(db, guild, channel, 'arcade', holder),
    out = (title, body) => ({
      ...say(settings, title, body),
      ...(['rules', 'stats', 'leaderboard'].includes(a) ? {} : {
        components: holder.round ? gameButtons(holder.round) : []
      })
    });
  // rules command ka kaam yahan hota hai.
  if (a === 'rules') return out('Prix arcade', 'One round per channel, 10 minutes, maximum 10 players (2 for XO/RPS). Multiplayer players join explicitly. Starts after 3 seconds. Use answer/letter/move/choose/tap. Typing games also accept ordinary messages. No wagers or paid rewards. Speed is server-receipt time, so network delay matters. Hints disable scoring.');
  // stats command ka kaam yahan hota hai.
  if (a === 'stats') {
    const score = await state(db, guild, user, 'arcade-score');
    return out('Arcade score', `${score.wins || 0} wins. ${score.rounds || 0} completed rounds.`);
  }
  // leaderboard command ka kaam yahan hota hai.
  if (a === 'leaderboard') {
    const r = await db.query("SELECT user_id,data FROM prix_member_state WHERE guild_id=$1 AND kind='arcade-score' ORDER BY COALESCE((data->>'wins')::int,0) DESC LIMIT 15", [guild]);
    return out('Arcade leaderboard', r.rows.map((s, n) => `${n + 1}. <@${s.user_id}> • ${s.data.wins || 0}`).join('\n'));
  }
  if (GAME_KINDS.includes(a)) {
    if (holder.round && !holder.round.done && holder.round.expires > Date.now()) throw userError('Finish or stop this channel’s active round first.');
    holder.round = newRound(a, i.options.getString('mode') ?? 'single', user);
    await save();
    return out('Arcade • ' + a, roundText(holder.round));
  }
  const r = holder.round;
  if (i.expectedRoundId && r?.id !== i.expectedRoundId) throw userError('This game panel expired.');
  if (!r || r.done || r.expires <= Date.now()) throw userError('No active round. Start one with /play.');
  const startId = 'games.play-' + r.kind;
  if (services?.commercialCache) {
    const catalog = await services.commercialCache.get(),
      overrides = effectiveOverrides(settings.commands?.[startId] || {}, policyFor(catalog, settings.plan, startId));
    if (!(await services.commercialCache.allows(settings.plan, startId)) || overrides.enabled === false) throw userError('Command unavailable.');
    if (overrides.allowedRoleIds?.length && !overrides.allowedRoleIds.some(id => i.member?.roles?.cache?.has(id))) throw userError('Your role cannot play this round.');
    if (overrides.allowedChannelIds?.length && !overrides.allowedChannelIds.includes(channel)) throw userError('This game is disabled in this channel.');
  }
  // status command ka kaam yahan hota hai.
  if (a === 'status') return out('Current round', roundText(r));
  // join command ka kaam yahan hota hai.
  if (a === 'join') {
    if (r.mode !== 'multi') throw userError('This is a solo round.');
    if (!r.players.includes(user)) {
      if (r.players.length >= (['xo', 'rps'].includes(r.kind) ? 2 : 10)) throw userError('Round is full.');
      r.players.push(user);
    }
    await save();
    return out('Joined', roundText(r));
  }
  // stop command ka kaam yahan hota hai.
  if (a === 'stop') {
    if (r.owner !== user) throw userError('Only the round creator can stop it.');
    r.done = true;
    await save();
    return out('Round stopped', 'Start another game whenever you are ready.');
  }
  if (!r.players.includes(user)) throw userError('Join first with /play join.');
  if (r.ready > Date.now()) throw userError('The round has not started yet.');
  if (['xo', 'rps'].includes(r.kind) && r.mode === 'multi' && r.players.length < 2) throw userError('Wait for a second player to join.');
  async function finish(winningUser, body) {
    r.done = true;
    for (const uid of r.players) {
      const score = await state(db, guild, uid, 'arcade-score');
      score.rounds = (score.rounds || 0) + 1;
      if (uid === winningUser && !r.hinted) score.wins = (score.wins || 0) + 1;
      await saveState(db, guild, uid, 'arcade-score', score);
    }
    await save();
    const result = out('Round complete', body + (winningUser ? `\nWinner: <@${winningUser}>${r.hinted ? ' (hint used; no score)' : ''}` : '\nNo scored winner.'));
    if (r.kind === 'rps') result.publish = true;
    return result;
  }
  // hint command ka kaam yahan hota hai.
  if (a === 'hint') {
    if (!r.answer || ['fast-word', 'fast-sentence', 'first-type'].includes(r.kind)) throw userError('No hint for this game.');
    r.hinted = true;
    await save();
    return out('Hint', `Answer starts with ${r.answer[0]} and contains ${r.answer.length} characters. This round no longer scores.`);
  }
  // move command ka kaam yahan hota hai.
  if (a === 'move') {
    if (r.kind !== 'xo') throw userError('Start XO first.');
    const mark = r.turn % 2 === 0 ? 'X' : 'O',
      actor = r.mode === 'single' ? r.owner : r.players[r.turn % 2];
    if (user !== actor) throw userError('It is the other player’s turn.');
    const square = i.options.getInteger('square') - 1;
    if (r.board[square]) throw userError('That square is occupied.');
    r.board[square] = mark;
    r.turn++;
    let result = winner(r.board);
    if (!result && r.mode === 'single') {
      r.board[botMove(r.board)] = 'O';
      r.turn++;
      result = winner(r.board);
    }
    if (result) return finish(result === 'draw' ? null : result === 'X' ? r.players[0] : r.mode === 'multi' ? r.players[1] : null, roundText(r) + '\nResult: ' + result);
    await save();
    return out('XO', roundText(r));
  }
  // choose command ka kaam yahan hota hai.
  if (a === 'choose') {
    if (r.kind !== 'rps') throw userError('Start RPS first.');
    if (r.mode === 'multi' && !i.id) throw userError('Use /play choose so your move stays hidden.');
    if (r.choices[user]) throw userError('Your move is already locked.');
    r.choices[user] = i.options.getString('choice');
    const other = r.mode === 'single' ? r.botChoice : r.choices[r.players.find(v => v !== user)];
    if (!other) {
      await save();
      return out('Move locked', 'Waiting for the other player. Your move is hidden.');
    }
    const left = r.choices[r.players[0]],
      right = r.mode === 'single' ? r.botChoice : r.choices[r.players[1]],
      win = left === right ? null : {
        rock: 'scissors',
        paper: 'rock',
        scissors: 'paper'
      }[left] === right ? r.players[0] : r.mode === 'multi' ? r.players[1] : null;
    return finish(win, `${left} versus ${right}.`);
  }
  // tap command ka kaam yahan hota hai.
  if (a === 'tap') {
    if (r.kind !== 'first-tap') throw userError('Start first-tap first.');
    return finish(user, 'First tap accepted.');
  }
  // letter command ka kaam yahan hota hai.
  if (a === 'letter') {
    if (!['hangman', 'word'].includes(r.kind)) throw userError('Use letter only in word games.');
    const letter = normalize(i.options.getString('letter'));
    if (!/^[a-z]$/.test(letter)) throw userError('Enter one letter A–Z.');
    if (r.guessed.includes(letter)) throw userError('Letter already guessed.');
    r.guessed.push(letter);
    const misses = r.guessed.filter(c => !r.answer.includes(c)).length;
    if ([...r.answer].every(c => r.guessed.includes(c))) return finish(user, 'Word solved: ' + r.answer);
    if (misses >= 6) return finish(null, 'Six incorrect letters. Answer: ' + r.answer);
    await save();
    return out('Word puzzle', roundText(r) + `\nMisses ${misses}/6.`);
  }
  if (a !== 'answer' || !r.answer) throw userError('Use the action appropriate to this game.');
  if ((r.attempts[user] || 0) >= 10) throw userError('Your attempts are used. Wait for the next round.');
  const answer = normalize(i.options.getString('text'));
  r.attempts[user] = (r.attempts[user] || 0) + 1;
  if (answer === normalize(r.answer)) return finish(user, `Correct: ${r.answer}\nElapsed: ${((Date.now() - r.ready) / 1000).toFixed(2)} seconds.`);
  if (r.attempts[user] >= 10) {
    if (r.mode === 'single') return finish(null, 'Attempt limit reached. Answer: ' + r.answer);
    await save();
    return out('Attempt limit reached', 'Wait for the next round.');
  }
  await save();
  return out('Try again', r.kind === 'number' && /^\d+$/.test(answer) ? Number(answer) < Number(r.answer) ? 'Higher.' : 'Lower.' : `${10 - r.attempts[user]} attempts left.`);
}
