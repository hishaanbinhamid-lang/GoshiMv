import { adminDb } from './supabase/admin';

// Short-lived links for files in the private "market" bucket. Server only.
export async function signMarket(paths, seconds = 60 * 60) {
  const list = [...new Set((paths || []).filter(Boolean))];
  if (!list.length) return {};
  const { data } = await adminDb().storage.from('market').createSignedUrls(list, seconds);
  return Object.fromEntries((data || []).filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]));
}

export async function withMarketPhotos(items, seconds = 60 * 60) {
  const map = await signMarket((items || []).flatMap((i) => i.photos || []), seconds);
  return (items || []).map((i) => ({ ...i, photoUrls: (i.photos || []).map((p) => map[p]).filter(Boolean) }));
}
