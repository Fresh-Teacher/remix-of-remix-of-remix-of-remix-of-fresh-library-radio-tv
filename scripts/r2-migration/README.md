# Cloudflare R2 upload workflows

Imported from `keamahug-lab/fresh-teacher-hub` at commit
`a266776352b59de7642e016724d6ff0e4eebb7fb`. These manual GitHub Actions jobs
are separate from the website runtime.

## Set up the synced repository

In `Fresh-Teacher/remix-of-remix-of-remix-of-remix-of-fresh-library-radio-tv`,
open **Settings → Secrets and variables → Actions → New repository secret**.
Add `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` from your existing Cloudflare
R2 credentials. The token needs object read/write access to the selected bucket:
`fresh-music`, `fresh-documents`, or `thumbnails`.
Secrets in Lovable or the old GitHub repository are not copied by this import.
The workflows retain the original account ID, bucket names, and public addresses;
check these match your Cloudflare account before uploading.

After these files reach the repository's default branch, open **Actions**:

| Workflow | Selection |
| --- | --- |
| Migrate Fresh Radio Songs to Cloudflare R2 | Songs `0`, overwrite unchecked |
| Migrate Digital Library Documents to Cloudflare R2 | List `documents`, documents `0`, overwrite unchecked |
| Migrate All Images to Cloudflare R2 | Only `music` for album artwork, or `all` for the imported image lists |

Choose **Run workflow**. A small dry run checks sources without uploading;
it does not verify R2 access or skip existing objects. For actual transfers,
leave dry run unchecked. Existing keys are skipped unless overwrite is enabled.
Songs and documents have eight parallel runners; the document size budget is
shared across them. Restart completed size-limited runs to continue the batch.
GitHub Actions runtime and Cloudflare storage/operations may incur charges.

Download the report artifacts after each run. Reports distinguish uploaded,
skipped, source-failed, bucket-failed, and not-reached files. A successful job
can still have source failures; inspect the reports, not just the green tick.

## Scope and safety

- Songs use this repository's `public/data/music-catalog/artists` instead of the
  old remote snapshot, so removed Maasokulutimbe tracks are not reintroduced.
- The confirmed-dead ExoticNotes PDF is excluded from the documents list.
- Other lists are the original migration snapshots, not a new inventory audit.
- The image lists do not contain a dedicated mirror of
  `Springing-Starz/garden-paths-atlas/public/thumbs`; `all` does not guarantee
  every current book thumbnail is covered.
- Uploads do not modify catalogs, switch artwork delivery, or register new
  URLs in `src/data/cloudflare-verified.json`. Verify reports before that follow-up.
- This import has not triggered any transfer or workflow.

## Local checks

```sh
python3 -m unittest discover -s src/test -p 'test_r2_migration.py'
node --check scripts/r2-migration/migrate-images.mjs
```

GitHub Actions installs the runner's AWS dependency in its own folder;
the main application's dependencies and hosting configuration are unchanged.