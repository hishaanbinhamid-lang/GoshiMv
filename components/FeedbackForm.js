'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { submitFeedback } from '@/app/actions';

const LABELS = ['', 'Very bad', 'Not good', 'Okay', 'Good', 'Excellent'];

export default function FeedbackForm({ orderNo, token }) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(e) {
    e.preventDefault();
    if (!rating) return setError('Please tap the stars to rate your order.');
    setBusy(true);
    setError('');
    const res = await submitFeedback(orderNo, token, rating, comment);
    setBusy(false);
    if (res.error) return setError(res.error);
    router.refresh();
  }

  const shown = hover || rating;
  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-4">
      <div>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
              className={`text-4xl leading-none transition ${n <= shown ? 'text-amber-400' : 'text-line'}`}
            >
              ★
            </button>
          ))}
        </div>
        <p className="mt-1 h-5 text-sm text-mute">{LABELS[shown]}</p>
      </div>
      <div>
        <label className="label">Anything you&apos;d like to tell us? (optional)</label>
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} maxLength={1000} className="input" placeholder="Delivery, product quality, packing…" />
      </div>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="btn-dark">{busy ? 'Sending…' : 'Send feedback'}</button>
    </form>
  );
}
