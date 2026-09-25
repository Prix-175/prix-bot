-- Sirf old built-in website copy replace hoti hai; owner ka custom text same rahega.
BEGIN;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM prix_data_updates WHERE name = 'day14-plain-website-copy') THEN
    UPDATE commercial_catalog
    SET catalog = jsonb_set(catalog, '{website,headline}', to_jsonb('Manage your Discord server with Prix.'::text)),
        version = version + 1, updated_at = NOW()
    WHERE catalog #>> '{website,headline}' = 'Your community. A little more extraordinary.';
    UPDATE commercial_catalog
    SET catalog = jsonb_set(catalog, '{website,description}', to_jsonb('Manage moderation, roles, tickets and community tools from one dashboard. Set command permissions, customize responses and review server activity.'::text)),
        version = version + 1, updated_at = NOW()
    WHERE catalog #>> '{website,description}' = 'From a warm welcome to a well-run server. Prix brings moderation, roles, tickets and everyday tools together, with controls that feel like yours.';
    INSERT INTO prix_data_updates(name) VALUES ('day14-plain-website-copy');
  END IF;
END $$;
COMMIT;
