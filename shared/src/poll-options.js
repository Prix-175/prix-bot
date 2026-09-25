/* poll options: bot aur dashboard dono me use hone wala common code. */
export const POLL_OPTIONS_MAX_LENGTH = 3500;
export function parsePollOptions(input) {
  const text = String(input ?? '').trim();
  if (text.length > POLL_OPTIONS_MAX_LENGTH) throw new Error(`Keep all poll options together within ${POLL_OPTIONS_MAX_LENGTH} characters so the complete poll can be displayed.`);
  // Commas, pipes and newlines support multiword choices. Without a separator,
  // simple choices such as "Yes No" or "Y N" work too.
  const values = (/[,|\n\r]/.test(text) ? text.split(/\r?\n|[,|\r]/) : text.split(/\s+/)).map(value => value.trim());
  if (values.length < 2 || values.length > 10 || values.some(value => value.length === 0)) {
    throw new Error('Use 2–10 non-empty options. One character is enough: options:"Y,N". Separate multiword options with commas or |.');
  }
  if (new Set(values.map(value => value.toLowerCase())).size !== values.length) throw new Error('Each poll option must be different. Example: options:"Yes,No".');
  return values;
}
