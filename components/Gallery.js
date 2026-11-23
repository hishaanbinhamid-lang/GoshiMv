'use client';

import { useState } from 'react';

export default function Gallery({ images = [], name }) {
  const [i, setI] = useState(0);
  if (images.length === 0) {
    return <div className="flex aspect-square items-center justify-center rounded-2xl bg-sand text-mute">No image</div>;
  }
  const current = images[Math.min(i, images.length - 1)];
  return (
    <div>
      <div className="aspect-square overflow-hidden rounded-2xl bg-sand">
        <img src={current.url} alt={name} className="h-full w-full object-cover" />
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {images.map((img, idx) => (
            <button
              key={img.id || idx}
              onClick={() => setI(idx)}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${idx === i ? 'border-ink' : 'border-transparent'}`}
            >
              <img src={img.thumb_url || img.url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
