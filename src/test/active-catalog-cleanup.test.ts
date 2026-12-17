import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import artists from '@/data/music/artists.json';
import exoticNotesOverlay from '@/data/integrated-documents/exoticnotes-general.json';
import { allTracks, collectionById } from '@/lib/music/collections';
import { cloudflareDocumentUrl, isCloudflareOnlyDocument } from '@/lib/cloudflare-documents';
import { cloudflareSongUrl, isCloudflareOnlySong } from '@/lib/cloudflare-media';
import { isVerifiedCloudflareUrl } from '@/lib/cloudflare-verified';

const removedMusic = JSON.parse(readFileSync(resolve('.lovable/audits/cloudflare-cleanup-20261217/removed-music.json'), 'utf8')) as Array<{ audioUrl: string }>;
const removedDocuments = JSON.parse(readFileSync(resolve('.lovable/audits/cloudflare-cleanup-20261217/removed-documents.json'), 'utf8')) as Array<{ pdfUrl: string }>;

describe('active Cloudflare catalog cleanup', () => {
  it('does not restore tracks confirmed missing from storage and their suspended provider', () => {
    expect(removedMusic).toHaveLength(3303);
    const activeUrls = new Set(allTracks.map((track) => track.audioUrl));
    for (const removed of removedMusic) expect(activeUrls.has(removed.audioUrl)).toBe(false);
  });

  it('does not restore missing ExoticNotes documents in the search and detail overlay', () => {
    expect(removedDocuments).toHaveLength(1);
    const activeUrls = new Set(exoticNotesOverlay.map((row) => row.item.pdfUrl));
    for (const removed of removedDocuments) expect(activeUrls.has(removed.pdfUrl)).toBe(false);
  });

  it('removes the confirmed missing note from the source catalogs as well', () => {
    const sources = readdirSync('src/data/new-documents').filter(file => file.endsWith('.json')).map(file => readFileSync(resolve('src/data/new-documents', file), 'utf8'));
    for (const removed of removedDocuments) expect(sources.some(source => source.includes(removed.pdfUrl))).toBe(false);
  });

  it('preserves the available ExoticNotes copy and resolves it directly from Cloudflare', () => {
    const source = 'https://exoticnotes.com/books/download/file/-academy-biotechnology.pdf';
    expect(exoticNotesOverlay.some(row => row.item.pdfUrl === source)).toBe(true);
    const stored = cloudflareDocumentUrl(source);
    if (!stored) throw new Error('Expected a stored document URL');
    expect(isVerifiedCloudflareUrl(stored)).toBe(true);
    expect(isCloudflareOnlyDocument(source)).toBe(true);
  });

  it('uses individual DjErycom verification without declaring an incomplete provider fully migrated', () => {
    const source = 'https://www.djerycom.ug/uploads/mp3/%20Ebyayita%20-%20Matia%20Kakumirizi%20(erycom)_1615922554.mp3';
    const stored = cloudflareSongUrl(source);
    if (!stored) throw new Error('Expected a stored song URL');
    expect(isVerifiedCloudflareUrl(stored)).toBe(true);
    expect(isCloudflareOnlySong(source)).toBe(true);
    expect(isCloudflareOnlySong('https://www.djerycom.ug/uploads/mp3/unverified-test.mp3')).toBe(false);
  });

  it('marks only artists with playable collection tracks as having songs', () => {
    for (const artist of artists) {
      const collection = collectionById.get(artist.id);
      if (artist.hasSongs) expect(collection?.tracks.length).toBeGreaterThan(0);
      else expect(collection).toBeUndefined();
    }
  });
});
