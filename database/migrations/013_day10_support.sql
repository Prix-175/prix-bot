BEGIN;

ALTER TABLE email_outbox
  ADD COLUMN IF NOT EXISTS report_id uuid REFERENCES support_requests(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS email_outbox_report_idx ON email_outbox(report_id);
CREATE TABLE IF NOT EXISTS prix_data_updates (
  name text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);

WITH additions(id) AS (
  VALUES
    ('fun.social-kill'),('fun.social-shoot'),('fun.social-8ball'),
    ('fun.social-ratewaifu'),('fun.social-howsimp'),('fun.social-howgay'),
    ('fun.social-pickup'),('fun.social-random-banner'),('fun.social-random-pfp'),
    ('fun.social-facts'),('games.arcade-connect4'),('games.arcade-quiz'),
    ('games.arcade-word-chain'),('games.arcade-unscramble'),('games.arcade-wordle'),
    ('games.arcade-match-challenge'),('games.arcade-coinflip'),
    ('games.arcade-truth-dare'),('utility.extra-translate'),('utility.extra-weather'),
    ('utility.extra-suggest'),('utility.extra-emojilist'),('utility.extra-shorten'),
    ('utility.extra-calc'),('utility.extra-timer')
), updated AS (
  SELECT cc.id,
    jsonb_set(
      cc.catalog,
      '{tiers}',
      COALESCE((
        SELECT jsonb_agg(
          jsonb_set(
            tier_row.tier,
            '{commandIds}',
            COALESCE((
              SELECT to_jsonb(array_agg(command_id ORDER BY command_id))
              FROM (
                SELECT DISTINCT value AS command_id
                FROM jsonb_array_elements_text(COALESCE(tier_row.tier->'commandIds','[]'::jsonb))
                WHERE value NOT IN (
                  'utility.afk-clear','utility.afk-status','utility.afk-list',
                  'utility.afk-autoreturn','utility.afk-remove','utility.length',
                  'utility.wordcount','utility.uppercase','utility.lowercase',
                  'utility.convert','utility.format-number','tickets.ticketpanel-list'
                )
                AND (value NOT LIKE 'games.%' OR value LIKE 'games.play-%' OR value LIKE 'games.arcade-%')
                UNION
                SELECT id FROM additions
              ) AS retained
            ), '[]'::jsonb)
          )
        )
        FROM jsonb_array_elements(COALESCE(cc.catalog->'tiers','[]'::jsonb)) AS tier_row(tier)
      ), '[]'::jsonb)
    ) AS catalog
  FROM commercial_catalog AS cc
  WHERE NOT EXISTS (
    SELECT 1 FROM prix_data_updates WHERE name='day10-command-access'
  )
)
UPDATE commercial_catalog AS cc
SET catalog=updated.catalog, version=cc.version+1, updated_at=now()
FROM updated
WHERE cc.id=updated.id;

INSERT INTO prix_data_updates(name)
VALUES ('day10-command-access')
ON CONFLICT (name) DO NOTHING;

COMMIT;
