import { describe, expect, it } from 'vitest';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import { artworkFallback, resolveArtwork } from '@/lib/music/artwork';
import { CLOUDFLARE_IMAGE_BASE } from '@/lib/cloudflare-media';

describe('R2 music artwork', () => {
  it.each([
    'https://cdn.howwe.ug/_arts_/_180_/artist.webp',
    'https://www.djerycom.ug/uploads/cover.jpg',
    'https://raw.githubusercontent.com/Fresh-Teacher/Fresh-Teacher-s-Radio/main/logo.png',
  ])('uses the migration filename for %s', source => {
    const filename = `${bytesToHex(sha256(utf8ToBytes(source))).slice(0, 24)}.webp`;
    expect(resolveArtwork(source)).toBe(`${CLOUDFLARE_IMAGE_BASE}/music/artwork/${filename}`);
    expect(resolveArtwork(source)).toBe(`${CLOUDFLARE_IMAGE_BASE}/music/artwork/${filename}`);
  });

  it('keeps the original as fallback only after the R2 copy fails', () => {
    const source = 'https://cdn.howwe.ug/_arts_/_180_/artist.webp';
    expect(artworkFallback(source, resolveArtwork(source))).toBe(source);
    expect(artworkFallback(source, source)).toBeUndefined();
  });

  it('preserves known unsaved covers and unrelated external images', () => {
    for (const source of [
      'https://cdn.howwe.ug/_arts_/_180_/howwe_1589750416.webp',
      'https://example.org/live-station.png',
      '',
    ]) {
      expect(resolveArtwork(source)).toBe(source);
      expect(artworkFallback(source, source)).toBeUndefined();
    }
  });
});