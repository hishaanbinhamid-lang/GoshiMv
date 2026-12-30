import { adminDb } from './supabase/admin';

// Short-lived links for giveaway photos (the bucket is private). Server only.
export async function withPhotoUrls(items, seconds = 60 * 60) {
  const paths = [...new Set((items || []).flatMap((i) => i.photos || []))];
  if (!paths.length) return (items || []).map((i) => ({ ...i, photoUrls: [] }));
  const { data } = await adminDb().storage.from('giveaway').createSignedUrls(paths, seconds);
  const map = Object.fromEntries((data || []).filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]));
  return items.map((i) => ({ ...i, photoUrls: (i.photos || []).map((p) => map[p]).filter(Boolean) }));
}
