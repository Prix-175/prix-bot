# Prix v3 — Day12 update

Day12 closes the current command/help, security, support and policy pass. The source remains the existing Prix v3 architecture; this update does not introduce a second runtime or a separate database.

## Shipped

- Added a modern Trust & Policies center with Terms, Privacy, Refunds & Cancellation, Cookies & Storage, Acceptable Use, Beta & Reliability, and Security & Disclosure pages. Sections are searchable, expandable and printable.
- Added a global beta notice and a setup-only Discord beta notice. “Ignore” dismisses the notice for the current beta version; Contact us exposes configured Discord, Instagram and email links.
- Added configurable public contact and legal values through `.env`: `SUPPORT_DISCORD_USER_ID`, `SUPPORT_INSTAGRAM_USERNAME`, `SUPPORT_EMAIL`, `PUBLIC_WEBSITE_URL`, `PRIX_BETA_ENABLED`, `PRIX_BETA_VERSION`, `LEGAL_OPERATOR_NAME`, `LEGAL_CONTACT_EMAIL`, and `LEGAL_EFFECTIVE_DATE`.
- Added a searchable, category-filtered and paginated command library with full usage, options, permission and readiness details.
- Fixed help/command guidance so prefix errors use the actual command syntax and no longer show an unrelated role example. Added `setup` to slash and prefix routing.
- Enforced catalog permission labels before execution, surfaced clear “in development” guidance, and kept incomplete game actions visibly marked.
- Added the static command audit: 604 catalog actions, 24 categories, 44 slash roots, 115 help pages, no audit failures.
- Hardened request handling with bounded JSON bodies, timeouts, safer error mapping, redacted request logs, actor-aware API rate limits, cookie size limits, fail-closed owner checks and complete logout cookie cleanup.
- Support requests now accept privacy, billing and security categories. Data cleanup runs even when Brevo is disabled, while Brevo credentials stay server-side.
- Kept billing disabled and clearly labelled all checkout behavior as test/no-charge. No payment provider credentials are required for this build.

## Verification

- `npm --prefix services/bot test`: 53 passed.
- `npm --prefix services/api test`: 18 passed.
- `npm test`: 568 passed, 0 failed, 1 skipped.
- `npm run audit:commands`: 604/604 entries passed, no failures.
- `npm run build`: passed; all policy, dashboard and API routes compiled.

The audit is static and the build is automated. Live Discord permissions, OAuth provider settings, email delivery and production deployment still need a short test in the owner's environment.

## Before public launch

Fill the optional contact/legal values, review the policy wording with the adult/operator responsible for the service, keep real secrets out of screenshots and repositories, configure a production database/Redis with backups, and complete live OAuth, Discord and payment-provider checks. The policy pages are product drafts until that review is complete.
