# NEXUS v1.2 — Shared Hosting Edition

See `README-INSTALL-GR.md` at the repository root for deployment. `public_html/` contains only the HTTP entrypoint and JS; `nexus-private/` must live outside every document root. Copy `config.example.php` to `config.php` before deploying. The application uses HTTPS and the existing SQLite schema. Library viewing, uploads, and deletions are open to every visitor. No rewrite rules, framework, or CLI are required.

## Features retained
- Multiple replay uploads, SHA-256 deduplication, searchable replay library.
- Unified Player + Hero analytics (portrait, nickname, BattleTag, statistics and filters); no separate Players/Heroes toggles.
- Scoreboard, damage distribution, player profile, matchups (death participation), death map, timeline, teamfights, position heatmaps, XP and objectives, all metrics, CSV/JSON exports.
- Experimental role-relative performance rating and comparison of recorded match statistics.
- 14 map images and 90 portrait paths with local caching. Images are NOT bundled. The PHP edition downloads requested images automatically on demand. To attempt to preload the full image catalog, run `php preload.php` once while online. Missing assets show a fallback; map calibration is approximate. No replay data is sent to the image providers.

## Architecture
- `public_html/index.php`: HTTPS router with session-based CSRF checks; query parameter `route` for root/subdirectory hosting.
- `src/Replay.php`: native MPQ hash/decrypt, sector decompression, versioned tracker decoding and stats extraction.
- `src/Analytics.php`: history aggregation, player/hero identities and position extraction.
- `src/Library.php`: PDO SQLite storage and deduplication.
- `src/Assets.php`, `src/assets.json`: image catalog and cache.
- `dashboard.html` in the private folder; public JS modules: dashboard and interactive views.
- `analyze.php`: optional CLI parser: `php analyze.php input.StormReplay output.json`.

## Limitations
The replay format is reverse-engineered from the existing parser. Only the original Infernal Shrines replay (build 98785) was used for parity checks. Other builds, compression combinations, maps and modes have not been comprehensively verified. Exact per-target damage and continuous movement are not available in the extracted tracker data. Teamfights are inferred from spatial/temporal death clusters, and rating weights are experimental; neither is a definitive skill measure. Unknown or ambiguous identities remain unverified. Xal'atath is not present in the existing portrait catalog. Private login usernames are not available. The map images and hero art belong to Blizzard; sources: https://github.com/kevinchtsang/heroes-of-the-storm-analysis and https://github.com/heroespatchnotes/heroes-talents . Protocol reference: https://github.com/Blizzard/heroprotocol .

## Testing
Run `php tests/smoke.php` for synthetic checks, or `php tests/smoke.php "your replay.StormReplay"` for parser and temporary database checks. Run JS tests from `tests/js/` with Node while the original package folder layout is retained; fixture-based timeline assertions specifically expect the original Infernal Shrines fixture. The sample replay is not distributed.

Original PHP edition validation: PHP lint, synthetic history tests, and JS regression tests. Real fixture parity used a test-only libbz2 adapter because the PHP bz2 module is absent in the build environment. The PHP parser output and library aggregates were compared with the Python original; the actual PHP bz2 extension and PDO SQLite endpoints are not end-to-end verified. No browser visual or asset download validation. The adapter is NOT required or included in the delivered PHP application.

Original password-protected release validation: PHP lint, synthetic history and login-rate-limit tests, JS module regressions (including the existing real-replay timeline JSON), inline JS syntax, and real localhost HTTP checks for a subdirectory installation, session cookies/login, unauthenticated denial, CSRF denial on upload/delete, map catalog, static JS and private config isolation. The missing-extension screen was verified. The actual shared-hosting HTTPS/PHP-FPM deployment, authenticated full dashboard, PDO SQLite import and native bz2 decoding were not end-to-end tested here because the necessary extensions and hosting account are unavailable. No real replay, credentials, database or test session files are included.

## v1.1 - Premium Player Profile
Click a Player + Hero row or the player's portrait/name in the Scoreboard. The modal displays match overview, talents, detailed stats, and library history for the selected hero or all heroes. Match-specific tabs require the corresponding selected replay. The profile uses all imported maps/teams, not the current grid filters. The SQLite schema is unchanged. Do not overwrite your live config.php, library.sqlite3 or asset caches. Update public_html/player-profile.js and nexus-private/dashboard.html together; no database migration is needed. The local BAT is not used on shared hosting. Test: `node tests/js/test_profile.js`.

### v1.2 — Damage & targets
The Player Profile includes recorded total damage taken, hero damage, teamfight damage taken, target-category damage statistics, and opponent rankings based on recorded death credits. No exact per-opponent damage is present in the supported tracker model; credits are not damage, focus or final blows. Incoming percentages can sum to over 100% because multiple opponents can be credited per death. Career history has an Analyze button for a specific match. No database migration.
