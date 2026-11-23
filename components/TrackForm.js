'use client';

import { useActionState } from 'react';
import { trackOrder } from '@/app/actions';

export default function TrackForm({ defaultOrderNo = '' }) {
  const [state, action, pending] = useActionState(trackOrder, null);
  return (
    <form action={action} className="card mt-6 space-y-4 p-5">
      <div>
        <label className="label">Order number</label>
        <input name="order_no" defaultValue={defaultOrderNo} placeholder="GMV-1001" required className="input" />
      </div>
      <div>
        <label className="label">Phone number</label>
        <input name="phone" inputMode="tel" placeholder="7XXXXXX" required className="input" />
      </div>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className="btn-dark w-full py-3">{pending ? 'Searching…' : 'Track order'}</button>
    </form>
  );
}
