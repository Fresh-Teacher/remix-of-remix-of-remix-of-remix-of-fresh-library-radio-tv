import base64
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
RUNNER = ROOT / 'scripts/r2-migration/migrate-images.mjs'


class R2MigrationTests(unittest.TestCase):
    def test_key_format_matches_existing_storage(self):
        source = 'https://www.djerycom.ug/uploads/mp3/example.mp3'
        expression = (f"import {{keyForUrl}} from {json.dumps(RUNNER.as_uri())};"
                      f"console.log(keyForUrl('tracks/', {json.dumps(source)}, 'audio'));")
        result = subprocess.run(['node', '--input-type=module', '-e', expression],
                                capture_output=True, text=True, check=True)
        self.assertEqual(result.stdout.strip(),
                         'tracks/' + hashlib.sha1(source.encode()).hexdigest()[:20] + '.mp3')

    def test_workflows_require_secrets_and_remain_manual(self):
        for name, bucket in [('songs', 'fresh-music'), ('documents', 'fresh-documents'),
                             ('images', 'thumbnails')]:
            with self.subTest(workflow=name):
                text = (ROOT / f'.github/workflows/migrate-{name}.yml').read_text()
                self.assertIn('workflow_dispatch:', text)
                self.assertNotIn('  push:', text)
                self.assertIn('R2_ACCESS_KEY_ID: ${{ secrets.R2_ACCESS_KEY_ID }}', text)
                self.assertIn('R2_SECRET_ACCESS_KEY: ${{ secrets.R2_SECRET_ACCESS_KEY }}', text)
                self.assertIn(f'R2_BUCKET_NAME: {bucket}', text)
                self.assertIn('run: node migrate-images.mjs', text)
                self.assertIn('working-directory: scripts/r2-migration', text)

    def test_pruned_document_is_not_in_upload_list(self):
        removed = json.loads((ROOT / '.lovable/audits/cloudflare-cleanup-20261217/removed-documents.json').read_text())
        urls = set(json.loads((ROOT / 'scripts/r2-migration/manifests/documents.json').read_text())['urls'])
        for item in removed:
            self.assertNotIn(item['pdfUrl'], urls)

    def test_song_list_uses_cleaned_local_catalog(self):
        manifest = json.loads((ROOT / 'scripts/r2-migration/manifests/songs.json').read_text())
        self.assertNotIn('repo', manifest)
        self.assertEqual(manifest['catalog'], 'public/data/music-catalog/artists')
        self.assertTrue((ROOT / manifest['catalog']).is_dir())

    def test_all_imported_manifests_are_valid(self):
        for path in (ROOT / 'scripts/r2-migration/manifests').glob('*.json'):
            with self.subTest(manifest=path.name):
                value = json.loads(path.read_text())
                self.assertTrue(isinstance(value, list) or
                                any(key in value for key in ['items', 'urls', 'catalog', 'folder']))

    def test_dry_run_checks_local_image_without_credentials(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            runner = root / 'scripts/r2-migration/migrate-images.mjs'
            runner.parent.mkdir(parents=True)
            shutil.copyfile(RUNNER, runner)
            manifests = runner.parent / 'manifests'
            manifests.mkdir()
            (manifests / 'site.json').write_text(json.dumps({
                'folder': 'public/site-assets', 'keyPrefix': 'site/'
            }))
            images = root / 'public/site-assets'
            images.mkdir(parents=True)
            (images / 'pixel.png').write_bytes(base64.b64decode(
                'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='))
            env = {key: value for key, value in os.environ.items() if not key.startswith('R2_')}
            env.update(MANIFEST='site', DRY_RUN='true', SHARD='1/1', LIMIT='0',
                       CONCURRENCY='1', MAX_GB='0')
            subprocess.run(['node', str(runner)], env=env, capture_output=True,
                           text=True, check=True)
            report = json.loads((runner.parent / 'reports/site.json').read_text())
            self.assertTrue(report['dryRun'])
            self.assertEqual(report['summary']['checked'], 1)
            self.assertEqual(report['summary']['uploaded'], 0)
            self.assertEqual(report['summary']['sourceFailed'], 0)

    def test_local_song_catalog_read_in_dry_run(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            runner = root / 'scripts/r2-migration/migrate-images.mjs'
            runner.parent.mkdir(parents=True)
            shutil.copyfile(RUNNER, runner)
            manifests = runner.parent / 'manifests'
            manifests.mkdir()
            shutil.copyfile(ROOT / 'scripts/r2-migration/manifests/songs.json', manifests / 'songs.json')
            artists = root / 'public/data/music-catalog/artists'
            artists.mkdir(parents=True)
            # A closed localhost port fails immediately, without contacting a provider.
            (artists / 'active.json').write_text(json.dumps({'artist': {}, 'tracks': [
                {'audio_url': 'http://127.0.0.1:1/active.mp3'}]}))
            (artists / 'removed.json').write_text(json.dumps({'artist': {}, 'tracks': []}))
            env = {key: value for key, value in os.environ.items() if not key.startswith('R2_')}
            env.update(MANIFEST='songs', DRY_RUN='true', SHARD='1/1', LIMIT='0',
                       CONCURRENCY='1', FETCH_ATTEMPTS='1', MAX_GB='0')
            subprocess.run(['node', str(runner)], env=env, capture_output=True, text=True, check=True)
            report = json.loads((runner.parent / 'reports/songs.json').read_text())
            self.assertEqual(report['summary']['total'], 1)
            self.assertEqual(report['summary']['sourceFailed'], 1)
            self.assertEqual(report['summary']['uploaded'], 0)


if __name__ == '__main__':
    unittest.main()