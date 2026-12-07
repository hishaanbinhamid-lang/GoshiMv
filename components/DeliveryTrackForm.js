'use client';

import { useActionState } from 'react';
import { trackDelivery } from '@/app/delivery-actions';

export default function DeliveryTrackForm({ defaultNo = '' }) {
  const [state, action, pending] = useActionState(trackDelivery, null);
  return (
    <form action={action} className="card space-y-4 p-5">
      <div>
        <label className="label">Request number</label>
        <input name="request_no" defaultValue={defaultNo} placeholder="GD-1001" required className="input" />
      </div>
      <div>
        <label className="label">Phone number</label>
        <input name="phone" inputMode="tel" placeholder="7XXXXXX" required className="input" />
      </div>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className="btn-dark w-full py-3">{pending ? 'Searching…' : 'Track request'}</button>
    </form>
  );
}
