import { adminDb } from './supabase/admin';

export const DEFAULT_SETTINGS = {
  delivery_fees: { doorstep: 5, boat: 15 },
  bank_accounts: [{ bank: 'Bank of Maldives (BML)', name: 'Hamid Rasheed', number: '7703243837101', currency: 'MVR' }],
  slip_timeout_minutes: 60,
  store: { phone: '', whatsapp: '', viber: '', is_open: true, min_order: 0, address: 'Hdh. Nellaidhoo, Maldives' },
  sms: { enabled: false, sender: 'Goshi MV', templates: {} },
};

export async function getSettings() {
  try {
    const { data } = await adminDb().from('settings').select('key,value');
    const out = { ...DEFAULT_SETTINGS };
    (data || []).forEach((r) => {
      out[r.key] = r.value;
    });
    return out;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSetting(key, value) {
  const { error } = await adminDb().from('settings').upsert({ key, value });
  if (error) throw new Error(error.message);
}
