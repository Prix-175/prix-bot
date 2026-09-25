/* command readiness: bot aur dashboard dono me use hone wala common code. */
// Known limitations found in Day12. The rest still needs live Discord acceptance testing.
export const COMMAND_LIMITATIONS = Object.freeze({
  'games.arcade-connect4': {
    state: 'in-development',
    note: 'Connect 4 has no playable board yet. Try /play xo for a working board game.'
  },
  'games.arcade-wordle': {
    state: 'in-development',
    note: 'Wordle is not playable yet. Try /play word for a supported guessing round.'
  },
  'games.arcade-match-challenge': {
    state: 'in-development',
    note: 'Match Challenge controls are not implemented yet. Try /play trivia.'
  },
  'games.arcade-word-chain': {
    state: 'limited',
    note: 'Shows rules for a manually played word chain; no automatic validation or scores.'
  },
  'games.arcade-quiz': {
    state: 'limited',
    note: 'A question-and-answer card, not an interactive quiz. Use /play trivia for an interactive round.'
  },
  'games.arcade-unscramble': {
    state: 'limited',
    note: 'Generates a scramble prompt; no automatic answer checking or scoring.'
  },
  'fun.social-kill': {
    state: 'limited',
    note: 'Text-only non-graphic reaction. Animated anime media is not implemented for this action.'
  },
  'fun.social-shoot': {
    state: 'limited',
    note: 'Text-only non-graphic reaction. Animated anime media is not implemented for this action.'
  },
  'fun.social-pat': {
    state: 'limited',
    note: 'Text-only reaction. Animated anime media is not implemented for this action.'
  },
  'fun.social-random-banner': {
    state: 'limited',
    note: 'Chooses among three Prix preview banners, not a searchable artwork library.'
  },
  'fun.social-random-pfp': {
    state: 'limited',
    note: 'Chooses among three Prix preview avatars, not a searchable artwork library.'
  }
});
export const commandReadiness = id => COMMAND_LIMITATIONS[id] ?? {
  state: 'beta',
  note: 'Beta command; live server acceptance testing is still required.'
};
