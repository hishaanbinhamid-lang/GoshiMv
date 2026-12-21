'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { adminDb } from '@/lib/supabase/admin';
import { assertPerm, ROLES, shopScope, assertShop, assertProductAccess } from '@/lib/auth';
import { saveSetting, getSettings } from '@/lib/settings';
import { sendOrderSms } from '@/lib/sms';
import { slugify } from '@/lib/utils';
import { sessionClient } from '@/lib/supabase/server';
import { tgApi, tgSend, webhookSecret, botToken, botUsername } from '@/lib/telegram';
import { SITE_URL } from '@/lib/utils';
import crypto from 'crypto';

// ---------- helpers ----------
function backPath(formData, fallback) {
  const b = String(formData.get('back') || '');
  return b.startsWith('/admin') ? b : fallback;
}
function withMsg(path, key, msg) {
  const [base, qs] = path.split('?');
  const sp = new URLSearchParams(qs || '');
  sp.delete('ok');
  sp.delete('error');
  sp.set(key, msg);
  return `${base}?${sp.toString()}`;
}
// Runs fn, then redirects back with ?ok= or ?error= (works with plain HTML forms).
async function run(formData, fallback, fn) {
  const path = backPath(formData, fallback);
  let ok = 'Saved';
  let err = null;
  try {
    ok = (await fn()) || 'Saved';
  } catch (e) {
    err = (e && e.message) || 'Something went wrong';
  }
  revalidatePath('/admin', 'layout');
  redirect(withMsg(path, err ? 'error' : 'ok', err || ok));
}
const str = (fd, k, n = 300) => String(fd.get(k) || '').trim().slice(0, n);
const numOr = (v, d = 0) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : d;
};
function dbErr(error) {
  if (error) throw new Error(error.message);
}

export async function logout() {
  const sb = await sessionClient();
  await sb.auth.signOut();
  redirect('/admin/login');
}

// ---------- orders ----------
const TRANSITIONS = {
  approve: { from: ['pending', 'slip_uploaded'], to: 'approved', perm: 'approve', sms: 'approved' },
  start: { from: ['approved'], to: 'out_for_delivery', perm: 'delivery', sms: 'out_for_delivery' },
  deliver: { from: ['out_for_delivery'], to: 'delivered', perm: 'delivery', sms: 'delivered' },
};

async function changeStatus(orderId, action, admin, note) {
  const t = TRANSITIONS[action];
  if (!t) throw new Error('Unknown action');
  const db = adminDb();
  const { data: order } = await db.from('orders').select('*').eq('id', orderId).single();
  if (!order) throw new Error('Order not found');
  if (!t.from.includes(order.status)) throw new Error(`Order ${order.order_no} is ${order.status.replace(/_/g, ' ')}; cannot do that.`);
  if (action === 'approve' && order.delivery_fee === null) throw new Error('Set the delivery charge first.');
  const { error } = await db.from('orders').update({ status: t.to, slip_deadline: null }).eq('id', orderId).eq('status', order.status);
  dbErr(error);
  await db.from('order_status_log').insert({ order_id: orderId, from_status: order.status, to_status: t.to, changed_by: admin.id, note: note || null });
  await sendOrderSms({ ...order, status: t.to }, t.sms);
}

export async function orderStatusAction(formData) {
  const action = str(formData, 'action');
  const id = str(formData, 'id');
  await run(formData, `/admin/orders/${id}`, async () => {
    const t = TRANSITIONS[action];
    if (!t) throw new Error('Unknown action');
    const admin = await assertPerm(t.perm);
    await changeStatus(id, action, admin);
    return 'Order updated';
  });
}

export async function bulkStatusAction(formData) {
  await run(formData, '/admin/orders', async () => {
    const action = str(formData, 'bulk_action');
    const ids = formData.getAll('ids').map(String);
    if (!ids.length) throw new Error('Select at least one order.');
    const t = TRANSITIONS[action];
    if (!t) throw new Error('Choose an action.');
    const admin = await assertPerm(t.perm);
    const errors = [];
    for (const id of ids) {
      try {
        await changeStatus(id, action, admin, 'Bulk update');
      } catch (e) {
        errors.push(e.message);
      }
    }
    if (errors.length) throw new Error(`${ids.length - errors.length} updated. ${errors.join(' ')}`);
    return `${ids.length} order(s) updated`;
  });
}

export async function rejectOrderAction(formData) {
  const id = str(formData, 'id');
  await run(formData, `/admin/orders/${id}`, async () => {
    const admin = await assertPerm('approve');
    const reason = str(formData, 'reason', 300);
    if (!reason) throw new Error('Please enter a reason for rejecting.');
    const db = adminDb();
    const { error } = await db.rpc('reject_order', { p_order_id: id, p_reason: reason, p_by: admin.id });
    dbErr(error);
    const { data: order } = await db.from('orders').select('*').eq('id', id).single();
    await sendOrderSms(order, 'rejected');
    return 'Order rejected and stock returned';
  });
}

export async function setDeliveryFeeAction(formData) {
  const id = str(formData, 'id');
  await run(formData, `/admin/orders/${id}`, async () => {
    const admin = await assertPerm('edit_order');
    const fee = numOr(formData.get('fee'), NaN);
    if (!Number.isFinite(fee) || fee < 0) throw new Error('Enter a valid delivery charge.');
    const db = adminDb();
    const { data: order } = await db.from('orders').select('*').eq('id', id).single();
    if (!order) throw new Error('Order not found');
    if (!['pending', 'slip_uploaded'].includes(order.status)) throw new Error('The charge can only be changed before approval.');
    const s = await getSettings();
    const mins = parseInt(s.slip_timeout_minutes, 10) || 60;
    const firstTime = order.delivery_fee === null;
    const total = Number(order.subtotal) + fee;
    const patch = { delivery_fee: fee, total, fee_set_at: new Date().toISOString() };
    if (firstTime && order.status === 'pending') patch.slip_deadline = new Date(Date.now() + mins * 60000).toISOString();
    const { error } = await db.from('orders').update(patch).eq('id', id);
    dbErr(error);
    await db.from('order_status_log').insert({
      order_id: id, from_status: order.status, to_status: order.status, changed_by: admin.id,
      note: `Delivery charge set to MVR ${fee.toFixed(2)}`,
    });
    await sendOrderSms({ ...order, ...patch }, 'fee_set');
    return 'Delivery charge saved';
  });
}

export async function adjustItemAction(formData) {
  const orderId = str(formData, 'order_id');
  await run(formData, `/admin/orders/${orderId}`, async () => {
    const admin = await assertPerm('edit_order');
    const qty = parseInt(formData.get('qty'), 10);
    if (!Number.isFinite(qty) || qty < 0) throw new Error('Invalid quantity');
    const { error } = await adminDb().rpc('adjust_order_item', { p_item_id: str(formData, 'item_id'), p_qty: qty, p_by: admin.id });
    dbErr(error);
    return qty === 0 ? 'Item removed' : 'Quantity updated';
  });
}

export async function orderNotesAction(formData) {
  const id = str(formData, 'id');
  await run(formData, `/admin/orders/${id}`, async () => {
    await assertPerm('any');
    const patch = {};
    if (formData.has('delivery_note')) patch.delivery_note = str(formData, 'delivery_note', 500) || null;
    if (formData.has('internal_note')) patch.internal_note = str(formData, 'internal_note', 1000) || null;
    const { error } = await adminDb().from('orders').update(patch).eq('id', id);
    dbErr(error);
    return 'Notes saved';
  });
}

// ---------- products ----------
async function uniqueSlug(table, base, id) {
  const db = adminDb();
  let slug = base || 'item';
  for (let i = 2; i < 200; i++) {
    const { data } = await db.from(table).select('id').eq('slug', slug).maybeSingle();
    if (!data || data.id === id) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now()}`;
}

export async function getImageUploadUrl(ext) {
  await assertPerm('products_edit');
  const safe = ext === 'webp' ? 'webp' : 'jpg';
  const path = `uploads/${crypto.randomUUID()}.${safe}`;
  const db = adminDb();
  const { data, error } = await db.storage.from('product-images').createSignedUploadUrl(path);
  if (error) return { error: error.message };
  const { data: pub } = db.storage.from('product-images').getPublicUrl(path);
  return { path: data.path, token: data.token, publicUrl: pub.publicUrl };
}

export async function saveProduct(input) {
  try {
    const admin = await assertPerm('products_edit');
    const db = adminDb();
    const name = String(input.name || '').trim().slice(0, 150);
    if (!name) return { error: 'Product name is required.' };
    if (!input.vendor_id) return { error: 'Choose a shop / café.' };
    // Shop Staff can only save products into their own shop, and only edit their own shop's products.
    assertShop(admin, input.vendor_id);
    if (input.id) await assertProductAccess(admin, input.id);
    const { data: vendor } = await db.from('vendors').select('id,type').eq('id', input.vendor_id).single();
    if (!vendor) return { error: 'Shop not found.' };

    // Only Goshi MV staff choose what is featured on the home page; Shop Staff keep the current value.
    let featured = !!input.is_featured;
    if (shopScope(admin)) {
      if (input.id) {
        const { data: ex } = await db.from('products').select('is_featured').eq('id', input.id).maybeSingle();
        featured = !!(ex && ex.is_featured);
      } else featured = false;
    }

    const variants = (input.variants || [])
      .map((v) => ({
        id: v.id || null,
        name: String(v.name || '').trim().slice(0, 80),
        price: numOr(v.price, NaN),
        stock: Math.max(0, parseInt(v.stock, 10) || 0),
        sku: String(v.sku || '').trim().slice(0, 60) || null,
        is_active: v.is_active !== false,
      }))
      .filter((v) => v.name);
    if (variants.some((v) => !Number.isFinite(v.price) || v.price < 0)) return { error: 'Every option needs a valid price.' };
    const optionName = String(input.option_name || 'Option').trim().slice(0, 40) || 'Option';
    const hasVariants = variants.length > 0;
    const basePrice = hasVariants ? Math.min(...variants.map((v) => v.price)) : numOr(input.base_price, NaN);
    if (!Number.isFinite(basePrice) || basePrice < 0) return { error: 'Enter a valid price.' };

    const id = input.id || null;
    const slug = await uniqueSlug('products', slugify(input.slug || name), id);
    const row = {
      name,
      slug,
      vendor_id: vendor.id,
      category_id: input.category_id || null,
      description: String(input.description || '').slice(0, 3000),
      base_price: basePrice,
      has_variants: hasVariants,
      stock: hasVariants ? 0 : Math.max(0, parseInt(input.stock, 10) || 0),
      low_stock_threshold: Math.max(0, parseInt(input.low_stock_threshold, 10) || 5),
      is_active: input.is_active !== false,
      is_featured: featured,
      // Rashu products: choose Nellaidhoo only or Nationwide. Shops & cafés: Nellaidhoo only.
      nationwide: vendor.type === 'rashu' ? input.nationwide !== false : false,
    };

    let productId = id;
    if (id) {
      const { error } = await db.from('products').update(row).eq('id', id);
      if (error) return { error: error.message };
    } else {
      const { data, error } = await db.from('products').insert(row).select('id').single();
      if (error) return { error: error.message };
      productId = data.id;
    }

    // Variants
    const { data: existingVars } = await db.from('product_variants').select('id').eq('product_id', productId);
    const keepIds = variants.filter((v) => v.id).map((v) => v.id);
    const toDelete = (existingVars || []).map((v) => v.id).filter((vid) => !keepIds.includes(vid));
    if (toDelete.length) await db.from('product_variants').delete().in('id', toDelete);
    for (let i = 0; i < variants.length; i++) {
      const v = variants[i];
      const vrow = { product_id: productId, name: v.name, options: { [optionName]: v.name }, price: v.price, stock: v.stock, sku: v.sku, is_active: v.is_active, sort_order: i };
      if (v.id && (existingVars || []).some((e) => e.id === v.id)) await db.from('product_variants').update(vrow).eq('id', v.id);
      else await db.from('product_variants').insert(vrow);
    }
    if (!hasVariants) await db.from('products').update({ stock: row.stock }).eq('id', productId);

    // Images
    const images = (input.images || []).slice(0, 6);
    const { data: existingImgs } = await db.from('product_images').select('id,path,thumb_path').eq('product_id', productId);
    const keepImg = images.filter((m) => m.id).map((m) => m.id);
    const removed = (existingImgs || []).filter((m) => !keepImg.includes(m.id));
    if (removed.length) {
      await db.from('product_images').delete().in('id', removed.map((m) => m.id));
      const paths = removed.flatMap((m) => [m.path, m.thumb_path]).filter(Boolean);
      if (paths.length) await db.storage.from('product-images').remove(paths);
    }
    for (let i = 0; i < images.length; i++) {
      const m = images[i];
      const irow = { product_id: productId, url: m.url, thumb_url: m.thumb_url || m.url, path: m.path || null, thumb_path: m.thumb_path || null, is_primary: i === 0, sort_order: i };
      if (m.id) await db.from('product_images').update(irow).eq('id', m.id).eq('product_id', productId);
      else await db.from('product_images').insert(irow);
    }

    revalidatePath('/admin/products');
    return { ok: true, id: productId };
  } catch (e) {
    return { error: e.message || 'Could not save product.' };
  }
}

export async function quickUpdateProduct(formData) {
  await run(formData, '/admin/products', async () => {
    const admin = await assertPerm('products_edit');
    const id = str(formData, 'id');
    await assertProductAccess(admin, id);
    const patch = {};
    if (formData.has('stock')) patch.stock = Math.max(0, parseInt(formData.get('stock'), 10) || 0);
    if (formData.has('price')) patch.base_price = Math.max(0, numOr(formData.get('price'), 0));
    const { data: p } = await adminDb().from('products').select('has_variants').eq('id', id).single();
    if (p && p.has_variants) throw new Error('This product has options. Edit stock and price on the product page.');
    const { error } = await adminDb().from('products').update(patch).eq('id', id);
    dbErr(error);
    return 'Product updated';
  });
}

// Each button has its own action, so the choice never depends on which button the browser reports.
export async function productToggleAction(formData) {
  await productAction(formData, 'toggle');
}
export async function productDuplicateAction(formData) {
  await productAction(formData, 'duplicate');
}
export async function productDeleteAction(formData) {
  await productAction(formData, 'delete');
}

async function productAction(formData, action) {
  await run(formData, '/admin/products', async () => {
    const admin = await assertPerm('products_edit');
    const id = str(formData, 'id');
    await assertProductAccess(admin, id);
    const db = adminDb();
    if (action === 'toggle') {
      const { data: p } = await db.from('products').select('is_active').eq('id', id).single();
      dbErr((await db.from('products').update({ is_active: !p.is_active }).eq('id', id)).error);
      return p.is_active ? 'Product hidden' : 'Product visible';
    }
    if (action === 'delete') {
      dbErr((await db.from('products').update({ deleted_at: new Date().toISOString(), is_active: false }).eq('id', id)).error);
      return 'Product deleted';
    }
    if (action === 'duplicate') {
      const { data: p } = await db.from('products').select('*, product_variants(*), product_images(*)').eq('id', id).single();
      if (!p) throw new Error('Product not found');
      const slug = await uniqueSlug('products', p.slug + '-copy', null);
      const { product_variants: vars, product_images: imgs, id: _id, created_at, updated_at, ...rest } = p;
      const { data: np, error } = await db.from('products').insert({ ...rest, name: p.name + ' (copy)', slug, is_active: false, is_sample: false }).select('id').single();
      dbErr(error);
      if (vars && vars.length) await db.from('product_variants').insert(vars.map(({ id: _v, product_id, ...v }) => ({ ...v, product_id: np.id })));
      if (imgs && imgs.length) await db.from('product_images').insert(imgs.map(({ id: _i, product_id, path, thumb_path, ...m }) => ({ ...m, product_id: np.id })));
      return 'Product duplicated (hidden until you edit it)';
    }
    throw new Error('Unknown action');
  });
}

export async function importProductsCSV(rows) {
  try {
    const admin = await assertPerm('products_edit');
    const scope = shopScope(admin);
    const db = adminDb();
    const { data: vendors } = await db.from('vendors').select('id,slug,type');
    const { data: cats } = await db.from('categories').select('id,slug,name');
    const catList = [...(cats || [])];
    let created = 0;
    let updated = 0;
    const errors = [];
    for (const [idx, r] of rows.slice(0, 1000).entries()) {
      const line = idx + 2;
      const vendor = (vendors || []).find((v) => v.slug === String(r.vendor_slug || '').trim());
      if (!r.name) { errors.push(`Row ${line}: missing name`); continue; }
      if (!vendor) { errors.push(`Row ${line}: unknown vendor_slug "${r.vendor_slug}"`); continue; }
      if (scope && vendor.id !== scope) { errors.push(`Row ${line}: you can only import products for your own shop`); continue; }
      let cat = null;
      if (r.category) {
        const cs = slugify(r.category);
        cat = catList.find((c) => c.slug === cs);
        if (!cat && scope) { errors.push(`Row ${line}: unknown category "${r.category}" (ask Goshi MV to add it)`); continue; }
        if (!cat) {
          const { data } = await db.from('categories').insert({ name: r.category, slug: cs }).select('id,slug,name').single();
          if (data) { cat = data; catList.push(data); }
        }
      }
      const variants = [];
      let optionName = 'Option';
      if (r.variants) {
        const [opt, vals] = String(r.variants).includes(':') ? String(r.variants).split(/:(.*)/s) : ['Option', r.variants];
        optionName = opt.trim() || 'Option';
        String(vals || '').split('|').forEach((pair) => {
          const [n, p] = pair.split('=');
          if (n && n.trim()) variants.push({ name: n.trim(), price: numOr(p, numOr(r.base_price_mvr, 0)), stock: parseInt(r.stock, 10) || 0 });
        });
      }
      const slug = slugify(r.slug || r.name);
      const { data: existing } = await db.from('products').select('id').eq('slug', slug).maybeSingle();
      const input = {
        id: existing ? existing.id : null,
        name: r.name,
        slug,
        vendor_id: vendor.id,
        category_id: cat ? cat.id : null,
        description: r.description || '',
        base_price: r.base_price_mvr,
        stock: r.stock,
        is_active: true,
        is_featured: /^(yes|true|1)$/i.test(r.featured || ''),
        nationwide: !/^(no|false|0|nellaidhoo)$/i.test(String(r.nationwide || 'yes').trim()),
        option_name: optionName,
        variants: [],
        images: [],
      };
      if (existing) {
        const { data: ev } = await db.from('product_variants').select('id,name').eq('product_id', existing.id);
        input.variants = variants.map((v) => ({ ...v, id: (ev || []).find((e) => e.name === v.name)?.id || null }));
        const { data: ei } = await db.from('product_images').select('*').eq('product_id', existing.id).order('sort_order');
        input.images = ei || [];
        if (r.image_url && !(ei || []).some((m) => m.url === r.image_url)) input.images = [{ url: r.image_url, thumb_url: r.image_url }, ...input.images];
      } else {
        input.variants = variants;
        if (r.image_url) input.images = [{ url: r.image_url, thumb_url: r.image_url }];
      }
      const res = await saveProduct(input);
      if (res.error) errors.push(`Row ${line}: ${res.error}`);
      else if (existing) updated++;
      else created++;
    }
    return { ok: true, created, updated, errors };
  } catch (e) {
    return { error: e.message };
  }
}

// ---------- categories ----------
export async function saveCategoryAction(formData) {
  await run(formData, '/admin/categories', async () => {
    await assertPerm('categories');
    const id = str(formData, 'id');
    const name = str(formData, 'name', 80);
    if (!name) throw new Error('Name is required');
    const row = {
      name,
      slug: await uniqueSlug('categories', slugify(name), id || null),
      parent_id: str(formData, 'parent_id') || null,
      sort_order: parseInt(formData.get('sort_order'), 10) || 0,
    };
    if (row.parent_id && row.parent_id === id) row.parent_id = null;
    const db = adminDb();
    const { error } = id ? await db.from('categories').update(row).eq('id', id) : await db.from('categories').insert(row);
    dbErr(error);
    return id ? 'Category updated' : 'Category added';
  });
}

export async function deleteCategoryAction(formData) {
  await run(formData, '/admin/categories', async () => {
    await assertPerm('categories');
    dbErr((await adminDb().from('categories').delete().eq('id', str(formData, 'id'))).error);
    return 'Category deleted (its products are now uncategorised)';
  });
}

// ---------- vendors ----------
export async function saveVendorAction(formData) {
  const id = str(formData, 'id');
  await run(formData, '/admin/vendors', async () => {
    await assertPerm('vendors');
    const name = str(formData, 'name', 80);
    const type = str(formData, 'type');
    if (!name) throw new Error('Name is required');
    if (!['shop', 'cafe', 'rashu'].includes(type)) throw new Error('Choose a type');
    const allDay = formData.get('all_day') === 'on';
    const row = {
      name,
      type,
      slug: await uniqueSlug('vendors', slugify(str(formData, 'slug') || name), id || null),
      description: str(formData, 'description', 500) || null,
      logo_url: str(formData, 'logo_url', 500) || null,
      cover_url: str(formData, 'cover_url', 500) || null,
      opens_at: allDay ? null : str(formData, 'opens_at') || null,
      closes_at: allDay ? null : str(formData, 'closes_at') || null,
      is_active: formData.get('is_active') === 'on',
      sort_order: parseInt(formData.get('sort_order'), 10) || 0,
    };
    const db = adminDb();
    const { error } = id ? await db.from('vendors').update(row).eq('id', id) : await db.from('vendors').insert(row);
    dbErr(error);
    // Shops & cafés only deliver on Nellaidhoo. Rashu products keep each product's own choice.
    if (id && type !== 'rashu') await db.from('products').update({ nationwide: false }).eq('vendor_id', id);
    // Shop Staff accounts carry their shop's name, so rename them too.
    if (id) await db.from('profiles').update({ full_name: name }).eq('vendor_id', id).eq('role', 'shop_staff');
    return id ? `${name} updated` : `${name} added`;
  });
}

// ---------- users ----------
async function shopNameFor(db, vendorId) {
  const { data: v } = await db.from('vendors').select('name').eq('id', vendorId).maybeSingle();
  if (!v) throw new Error('Shop not found.');
  return v.name;
}

async function superAdminCount(db) {
  const { count } = await db.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'super_admin').eq('is_active', true);
  return count || 0;
}

export async function createUserAction(formData) {
  await run(formData, '/admin/users', async () => {
    await assertPerm('users');
    const email = str(formData, 'email', 120).toLowerCase();
    const password = String(formData.get('password') || '');
    let full_name = str(formData, 'full_name', 80);
    const role = str(formData, 'role');
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Enter a valid email');
    if (password.length < 8) throw new Error('Password must be at least 8 characters');
    if (!ROLES[role]) throw new Error('Choose a role');
    const vendor_id = role === 'shop_staff' ? str(formData, 'vendor_id') || null : null;
    if (role === 'shop_staff' && !vendor_id) throw new Error('Choose which shop / café this Shop Staff works for.');
    const db = adminDb();
    if (role === 'shop_staff') full_name = await shopNameFor(db, vendor_id); // Shop Staff are named after their shop
    if (!full_name) throw new Error('Enter a full name');
    const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name } });
    dbErr(error);
    dbErr((await db.from('profiles').upsert({ id: data.user.id, email, full_name, role, vendor_id, is_active: true })).error);
    return `${full_name || email} added as ${ROLES[role]}`;
  });
}

export async function updateUserAction(formData) {
  await run(formData, '/admin/users', async () => {
    const me = await assertPerm('users');
    const id = str(formData, 'id');
    const action = str(formData, 'action');
    const db = adminDb();
    const { data: u } = await db.from('profiles').select('*').eq('id', id).single();
    if (!u) throw new Error('User not found');
    if (action === 'role') {
      const role = str(formData, 'role');
      if (!ROLES[role]) throw new Error('Choose a role');
      if (u.role === 'super_admin' && role !== 'super_admin' && (await superAdminCount(db)) <= 1) throw new Error('You need at least one Super Admin.');
      const vendor_id = role === 'shop_staff' ? str(formData, 'vendor_id') || null : null;
      if (role === 'shop_staff' && !vendor_id) throw new Error('Choose which shop / café this Shop Staff works for.');
      const patch = { role, vendor_id };
      if (role === 'shop_staff') patch.full_name = await shopNameFor(db, vendor_id);
      dbErr((await db.from('profiles').update(patch).eq('id', id)).error);
      return 'Role updated';
    }
    if (action === 'toggle') {
      if (id === me.id) throw new Error('You cannot deactivate yourself.');
      if (u.is_active && u.role === 'super_admin' && (await superAdminCount(db)) <= 1) throw new Error('You need at least one Super Admin.');
      dbErr((await db.from('profiles').update({ is_active: !u.is_active }).eq('id', id)).error);
      return u.is_active ? 'User deactivated' : 'User activated';
    }
    if (action === 'password') {
      const password = String(formData.get('password') || '');
      if (password.length < 8) throw new Error('Password must be at least 8 characters');
      dbErr((await db.auth.admin.updateUserById(id, { password })).error);
      return 'Password changed';
    }
    throw new Error('Unknown action');
  });
}

// ---------- settings ----------
export async function saveSettingsAction(formData) {
  await run(formData, '/admin/settings', async () => {
    await assertPerm('settings');
    const current = await getSettings();
    await saveSetting('delivery_fees', {
      doorstep: Math.max(0, numOr(formData.get('fee_doorstep'), 5)),
      boat: Math.max(0, numOr(formData.get('fee_boat'), 15)),
    });
    const banks = [];
    for (let i = 0; i < 3; i++) {
      const number = str(formData, `bank_${i}_number`, 40);
      if (number) {
        banks.push({
          bank: str(formData, `bank_${i}_bank`, 80),
          name: str(formData, `bank_${i}_name`, 80),
          number,
          currency: str(formData, `bank_${i}_currency`, 10) || 'MVR',
        });
      }
    }
    if (!banks.length) throw new Error('Add at least one bank account.');
    await saveSetting('bank_accounts', banks);
    await saveSetting('slip_timeout_minutes', Math.max(10, parseInt(formData.get('slip_timeout'), 10) || 60));
    await saveSetting('store', {
      ...(current.store || {}),
      phone: str(formData, 'store_phone', 30),
      whatsapp: str(formData, 'store_whatsapp', 30),
      viber: str(formData, 'store_viber', 30),
      address: str(formData, 'store_address', 200),
      is_open: formData.get('store_is_open') === 'on',
      min_order: Math.max(0, numOr(formData.get('store_min_order'), 0)),
    });
    const templates = { ...((current.sms && current.sms.templates) || {}) };
    ['placed', 'placed_nationwide', 'fee_set', 'approved', 'rejected', 'out_for_delivery', 'delivered'].forEach((k) => {
      if (formData.has(`tpl_${k}`)) templates[k] = str(formData, `tpl_${k}`, 320);
    });
    await saveSetting('sms', {
      enabled: formData.get('sms_enabled') === 'on',
      sender: str(formData, 'sms_sender', 11) || 'Goshi MV',
      templates,
    });
    return 'Settings saved';
  });
}

export async function deleteSampleDataAction(formData) {
  await run(formData, '/admin/settings', async () => {
    await assertPerm('settings');
    if (str(formData, 'confirm') !== 'DELETE') throw new Error('Type DELETE to confirm.');
    const db = adminDb();
    const { data: prods } = await db.from('products').select('id').eq('is_sample', true);
    if (prods && prods.length) dbErr((await db.from('products').delete().eq('is_sample', true)).error);
    if (formData.get('vendor_photos') === 'on') {
      await db.from('vendors').update({ logo_url: null, cover_url: null, is_sample: false }).eq('is_sample', true);
    }
    return `${(prods || []).length} sample products deleted`;
  });
}

// ---------- Telegram ----------
// Super Admin: connect the bot to this website (run once, and again if the bot token changes).
export async function setupTelegramAction(formData) {
  await run(formData, '/admin/settings', async () => {
    await assertPerm('settings');
    if (!botToken()) throw new Error('Add TELEGRAM_BOT_TOKEN in Vercel → Settings → Environment Variables, redeploy, then try again.');
    const me = await tgApi('getMe');
    if (!me.ok) throw new Error('Telegram did not accept the bot token: ' + (me.description || 'unknown error'));
    const hook = await tgApi('setWebhook', {
      url: `${SITE_URL}/api/telegram`,
      secret_token: webhookSecret(),
      allowed_updates: ['message'],
      drop_pending_updates: true,
    });
    if (!hook.ok) throw new Error('Could not connect the bot: ' + (hook.description || 'unknown error'));
    await saveSetting('telegram', { username: me.result.username, connected_at: new Date().toISOString(), url: SITE_URL });
    return `Telegram bot @${me.result.username} connected`;
  });
}

// Any staff member: link their own Telegram account.
export async function connectTelegramAction() {
  const admin = await assertPerm('telegram');
  const username = await botUsername();
  if (!username) redirect('/admin/telegram?error=' + encodeURIComponent('The Telegram bot is not set up yet. Ask the Super Admin to connect it in Settings.'));
  const code = crypto.randomBytes(16).toString('hex');
  const { error } = await adminDb().from('profiles').update({ telegram_code: code }).eq('id', admin.id);
  if (error) redirect('/admin/telegram?error=' + encodeURIComponent(error.message));
  redirect(`https://t.me/${username}?start=s_${code}`);
}

export async function telegramTestAction(formData) {
  await telegramSelfAction(formData, 'test');
}
export async function telegramDisconnectAction(formData) {
  await telegramSelfAction(formData, 'disconnect');
}

async function telegramSelfAction(formData, action) {
  await run(formData, '/admin/telegram', async () => {
    const admin = await assertPerm('telegram');
    if (!admin.telegram_chat_id) throw new Error('Your Telegram is not connected yet.');
    if (action === 'test') {
      const res = await tgApi('sendMessage', { chat_id: admin.telegram_chat_id, text: '👋 Test message from Goshi MV. Your alerts are working.' });
      if (!res.ok) throw new Error('Could not send: ' + (res.description || 'unknown error'));
      return 'Test message sent. Check Telegram.';
    }
    if (action === 'disconnect') {
      await tgSend(admin.telegram_chat_id, 'Goshi MV alerts are turned off for this Telegram account.');
      dbErr((await adminDb().from('profiles').update({ telegram_chat_id: null, telegram_code: null }).eq('id', admin.id)).error);
      return 'Telegram disconnected';
    }
    throw new Error('Unknown action');
  });
}
