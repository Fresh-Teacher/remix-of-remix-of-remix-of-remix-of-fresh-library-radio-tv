# Availability cleanup — 17 December 2026

Removed catalog references only; no Cloudflare objects were deleted.

- **3,303 Maasokulutimbe songs:** stored URLs returned 404. All 319 initially rate-limited URLs were rechecked with two workers and also returned 404. Two source samples returned HTTP 403 with “Domain suspended or not configured”.
- **1 ExoticNotes document:** A-Level Inorganic Chemistry Notes returned 404 on storage and repeated 404s at its source. Removed from the source catalog and its integrated search/detail overlay.
- **4,897 ExoticNotes documents and 1,783 DjErycom tracks:** non-empty stored files confirmed; registered for direct Cloudflare delivery.
- **598 ExoticNotes documents:** original files available, retained despite an absent or uncertain stored copy.
- **87 ExoticNotes documents and 244 DjErycom tracks:** storage or source availability not conclusively established; retained for review, not treated as missing. Rate limits and ambiguous responses never justify deletion.

The earlier estimate of hundreds of missing ExoticNotes documents was not supported by the full audit. Only one file was confirmed missing from both locations.

`removed-music.json` and `removed-documents.json` are the removal manifests used by regression tests. `retained-for-review.json` records files without a verified storage copy, including working source files. `summary.json` records counts and provider evidence. These contain public catalog URLs, not credentials.

Validation: 44 focused application tests and five catalog-regeneration tests passed. No automatic source fallback was removed for the incomplete DjErycom provider as a whole.
