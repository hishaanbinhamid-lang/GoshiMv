// Browser-only image compression (used before uploading to Supabase Storage).

export async function compressImage(file, { maxSide, quality, maxSizeMB }) {
  const imageCompression = (await import('browser-image-compression')).default;
  return imageCompression(file, {
    maxWidthOrHeight: maxSide,
    initialQuality: quality,
    maxSizeMB: maxSizeMB || 10,
    fileType: 'image/webp',
    useWebWorker: true,
    alwaysKeepResolution: false,
  });
}

// Product photos: high quality, visually lossless.
export function compressProductImage(file) {
  return compressImage(file, { maxSide: 1600, quality: 0.88, maxSizeMB: 2 });
}

export function compressThumbnail(file) {
  return compressImage(file, { maxSide: 400, quality: 0.8, maxSizeMB: 0.2 });
}

// Payment receipts: small but readable.
export function compressReceipt(file) {
  return compressImage(file, { maxSide: 1280, quality: 0.68, maxSizeMB: 0.3 });
}
