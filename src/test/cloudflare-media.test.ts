import { describe, expect, it } from 'vitest';
import { cloudflareImageUrl, cloudflareSongUrl, isCloudflareOnlySong, withCloudflareImages } from '@/lib/cloudflare-media';
import { movieImageSources } from '@/lib/freshflix/movie-images';

const images = 'https://pub-7b75faf17883423fb426cb533f205a42.r2.dev';

describe('Cloudflare songs and pictures', () => {
  it('uses newly confirmed DjErycom audio without an external fallback', () => {
    const source = 'https://www.djerycom.ug/uploads/mp3/Buladina%20-%20Paulo%20Kafeero%20(erycom)_1520449832.mp3';
    expect(cloudflareSongUrl(source)).toBe('https://pub-c4490965054a47848aebc93781fbb89f.r2.dev/tracks/8de9b5cf513ff1ba4e01.mp3');
    expect(isCloudflareOnlySong(source)).toBe(true);
  });
  it('retains fallback for DjErycom audio still missing from R2', () => {
    expect(isCloudflareOnlySong('https://www.djerycom.ug/uploads/mp3/1996%20-%202012%20Ugandan%20Hits%20Nonstop%20-%20DJ%20Erycom%20(erycom)_1544324301.mp3')).toBe(false);
  });
  it('matches the uploaded song key', () => {
    expect(cloudflareSongUrl('https://www.howwe.ug/_fxs_/_upls_/_sngs_/nakupenda-1000voices-howwe-1545227742.mp3'))
      .toBe('https://pub-c4490965054a47848aebc93781fbb89f.r2.dev/tracks/386abca5f6acd531a3dd.mp3');
  });
  it('leaves live streams and other hosts on their own address', () => {
    expect(cloudflareSongUrl('https://stream.zeno.fm/ahtmyttw5mftv')).toBeNull();
    expect(cloudflareSongUrl('http://www.howwe.ug/song.mp3')).toBeNull();
    expect(cloudflareSongUrl('not an address')).toBeNull();
  });
  it('maps lesson thumbnails and saved posters by their own names', () => {
    expect(cloudflareImageUrl('https://i.ytimg.com/vi/ulabwRwzA_8/mqdefault.jpg')).toBe(`${images}/lessons/thumbnails/ulabwRwzA_8.jpg`);
    expect(cloudflareImageUrl('https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/ab/c.webp')).toBe(`${images}/media/ab/c.webp`);
    expect(cloudflareImageUrl('https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/../secret.webp')).toBeNull();
    expect(cloudflareImageUrl('https://image.tmdb.org/t/p/w342/poster.jpg')).toBeNull();
  });
  it('always keeps the original picture as the next choice', () => {
    const logo = 'https://example.org/logo.png';
    const [stored, original, ...rest] = withCloudflareImages([logo], 'radio');
    expect(stored).toMatch(new RegExp(`^${images}/radio/stations/[0-9a-f]{20}\\.png$`));
    expect(original).toBe(logo);
    expect(rest).toEqual([]);
    expect(withCloudflareImages([logo])).toEqual([logo]);
  });
  it('tries the stored lesson thumbnail before YouTube', () => {
    const image = 'https://i.ytimg.com/vi/ulabwRwzA_8/mqdefault.jpg';
    expect(movieImageSources({ kind: 'movie', title: 'Lesson', year: '', poster: image, backdrop: image }, true))
      .toEqual([`${images}/lessons/thumbnails/ulabwRwzA_8.jpg`, image]);
  });
});
