import verified from '@/data/cloudflare-verified.json';

const verifiedUrls = new Set(verified as readonly string[]);

/** Only individually checked, non-empty stored objects may lose their source fallback. */
export function isVerifiedCloudflareUrl(url: string) {
  return verifiedUrls.has(url);
}