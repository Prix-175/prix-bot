BEGIN;
-- Stable numbers are scoped to a server and record type. Deleted numbers are never reused.
ALTER TABLE community_records ADD COLUMN IF NOT EXISTS short_id BIGINT;
CREATE TABLE IF NOT EXISTS community_record_counters (
 guild_id TEXT NOT NULL, category TEXT NOT NULL, last_id BIGINT NOT NULL,
 PRIMARY KEY(guild_id,category)
);
WITH numbered AS (
 SELECT id, ROW_NUMBER() OVER(PARTITION BY guild_id,category ORDER BY created_at,id) AS n
 FROM community_records
)
UPDATE community_records c SET short_id=n.n FROM numbered n WHERE c.id=n.id AND c.short_id IS NULL;
INSERT INTO community_record_counters(guild_id,category,last_id)
 SELECT guild_id,category,MAX(short_id) FROM community_records GROUP BY guild_id,category
 ON CONFLICT(guild_id,category) DO UPDATE SET last_id=GREATEST(community_record_counters.last_id,EXCLUDED.last_id);
CREATE UNIQUE INDEX IF NOT EXISTS community_records_short_ref_idx ON community_records(guild_id,category,short_id);
CREATE OR REPLACE FUNCTION prix_assign_record_number() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE category_key TEXT;
BEGIN
 IF TG_NARGS>0 THEN category_key:=TG_ARGV[0]; ELSE category_key:=NEW.category; END IF;
 IF NEW.short_id IS NULL THEN
  INSERT INTO community_record_counters(guild_id,category,last_id) VALUES(NEW.guild_id,category_key,1)
  ON CONFLICT(guild_id,category) DO UPDATE SET last_id=community_record_counters.last_id+1
  RETURNING last_id INTO NEW.short_id;
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS prix_record_number ON community_records;
CREATE TRIGGER prix_record_number BEFORE INSERT ON community_records FOR EACH ROW EXECUTE FUNCTION prix_assign_record_number();
ALTER TABLE community_records ALTER COLUMN short_id SET NOT NULL;
-- Old DM reminders have no trusted delivery channel. Pause rather than expose them elsewhere.
UPDATE community_records SET state='paused',data=data||'{"deliveryError":"Choose a channel with /reminders channel, then reschedule."}'::jsonb
 WHERE category='reminders' AND state='active' AND NOT(data ? 'channelId');
-- Move saved schedule command switches without changing unrelated settings or tier data.
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM prix_data_updates WHERE name='day21-announcement-routing') THEN
  UPDATE guild_settings g SET settings=jsonb_set(g.settings,'{commands}',COALESCE((
   SELECT jsonb_object_agg(CASE WHEN key LIKE 'reminders.schedule-%' THEN replace(key,'reminders.schedule-','embeds.announcement-') ELSE key END,value)
   FROM jsonb_each(COALESCE(g.settings->'commands','{}'::jsonb))
  ),'{}'::jsonb)),version=version+1;
  UPDATE community_records c SET state='paused' FROM guild_settings g
   WHERE c.guild_id=g.guild_id AND c.category='schedule' AND c.state='active'
    AND g.settings->'modules'->>'reminders'='false';
  INSERT INTO prix_data_updates(name) VALUES('day21-announcement-routing');
 END IF;
END $$;

-- market numbers use the same counter, in an independent namespace.
ALTER TABLE prix9_listings ADD COLUMN IF NOT EXISTS short_id BIGINT;
WITH numbered AS (SELECT id,ROW_NUMBER() OVER(PARTITION BY guild_id ORDER BY created_at,id) AS n FROM prix9_listings)
 UPDATE prix9_listings r SET short_id=n.n FROM numbered n WHERE r.id=n.id AND r.short_id IS NULL;
INSERT INTO community_record_counters(guild_id,category,last_id)
 SELECT guild_id,'_market',MAX(short_id) FROM prix9_listings GROUP BY guild_id
 ON CONFLICT(guild_id,category) DO UPDATE SET last_id=GREATEST(community_record_counters.last_id,EXCLUDED.last_id);
CREATE UNIQUE INDEX IF NOT EXISTS prix9_listings_short_idx ON prix9_listings(guild_id,short_id);
DROP TRIGGER IF EXISTS prix_record_number ON prix9_listings;
CREATE TRIGGER prix_record_number BEFORE INSERT ON prix9_listings FOR EACH ROW EXECUTE FUNCTION prix_assign_record_number('_market');
ALTER TABLE prix9_listings ALTER COLUMN short_id SET NOT NULL;

-- tempban numbers use the same counter, in an independent namespace.
ALTER TABLE prix9_tempbans ADD COLUMN IF NOT EXISTS short_id BIGINT;
WITH numbered AS (SELECT id,ROW_NUMBER() OVER(PARTITION BY guild_id ORDER BY created_at,id) AS n FROM prix9_tempbans)
 UPDATE prix9_tempbans r SET short_id=n.n FROM numbered n WHERE r.id=n.id AND r.short_id IS NULL;
INSERT INTO community_record_counters(guild_id,category,last_id)
 SELECT guild_id,'_tempban',MAX(short_id) FROM prix9_tempbans GROUP BY guild_id
 ON CONFLICT(guild_id,category) DO UPDATE SET last_id=GREATEST(community_record_counters.last_id,EXCLUDED.last_id);
CREATE UNIQUE INDEX IF NOT EXISTS prix9_tempbans_short_idx ON prix9_tempbans(guild_id,short_id);
DROP TRIGGER IF EXISTS prix_record_number ON prix9_tempbans;
CREATE TRIGGER prix_record_number BEFORE INSERT ON prix9_tempbans FOR EACH ROW EXECUTE FUNCTION prix_assign_record_number('_tempban');
ALTER TABLE prix9_tempbans ALTER COLUMN short_id SET NOT NULL;

COMMIT;
