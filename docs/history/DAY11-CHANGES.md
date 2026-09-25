# Prix Day11

This release applies the requested help, polls and landing-page fixes to the
complete Day10 package. There are no new categories, billing changes, credential
changes or new database migrations.

- Help category cards now show syntax and a prefix example, plus a selector for
  full command details. Required/optional fields are derived from the same
  option schema used to register slash commands and parse prefix commands.
- Searches expose every matching catalog command through Previous/Next rather
  than returning at most 15 and cutting a long description at 4,096 characters.
- Detail menus include every option, role permissions, choices, permission
  requirements and saved aliases. Help shortcut lookup uses the prefix router.
- No-embed replies retain full page text, with a text attachment if necessary.
- Polls accept one-character options, yes/no, commas, pipes and newlines. Simple
  space-separated options work too. The per-option 150-character cap is removed;
  the combined option input is limited to 3,500 characters to fit poll output.
- Empty/duplicate choices are rejected clearly. Creation displays options and
  voting instructions. Existing vote, ownership and option-edit checks remain.
- Only the landing page hides Back. The standard headline is split into
  "Your Community", "A little more", "Extraordinary" with responsive sizing.
- Owner-defined custom headlines still render as saved; no marketing text or
  credentials are overwritten in the database.

Read START-DAY11.txt for the short Windows update instructions.

## Verification

- Dashboard build and full root regression suite: 568 passed, 1 skipped.
- Bot suite: 50 passed, including every command's help detail and all help pages.
- New poll tests cover prefix/slash input, PostgreSQL persistence, short/long
  options, voting, result display and rollback for invalid input.
- Server-rendered HTML confirms three headline spans and Back absent only on /.
- Browser screenshot capture was unavailable because the browser download timed out.
- Live Discord interactions need validation on your test server. Local tests
  do not assert that every inherited Day10 game/provider workflow is complete.
