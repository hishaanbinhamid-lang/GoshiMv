# Goshi MV — Product Requirements Document (PRD)

**Version:** 1.0 (MVP)
**Date:** 23 November 2026
**Owner:** Goshi MV, Hdh. Nellaidhoo, Maldives
**Domain:** goshimv.com
**Status:** v1.2: built (see README.md for setup)

---

## 1. Overview

Goshi MV is an online marketplace for Hdh. Nellaidhoo. Customers can browse products from every shop and café on the island, plus Goshi MV's own "Rashu Products", in one place. They can add items from several shops to **one cart**, pay by bank transfer, upload the payment receipt (slip), and get the order delivered to their door or boat on the island.

Rashu Products can also be delivered **nationwide** to other islands.

### 1.1 Goals
- Put every product available on Nellaidhoo online, with stock, variants, categories and images.
- Let customers order from many shops in one checkout.
- Replace cash/phone ordering with a clear, trackable order flow.
- Give the Goshi MV team a full admin dashboard for products, orders, users and stats.
- Run on free tiers (Vercel + Supabase) at launch.

### 1.2 Out of scope (v1)
- Online payment gateway (customers upload a bank receipt instead).
- Customer accounts, logins and saved addresses (guest checkout only).
- Shop owner logins (only the Goshi MV team manages products).
- Dhivehi language (English only).
- Mobile apps (the website is mobile-first and works like an app on phones).
- Ratings and reviews, coupons, loyalty points.

---

## 2. Users & Roles

### 2.1 Customers (public, no login)
| Type | Who | What they can order |
|---|---|---|
| **Island customer** | People living on or visiting Nellaidhoo, including boats at the harbour | Everything: Shops, Cafés, Rashu Products |
| **Nationwide customer** | People on any other island in the Maldives | **Rashu Products only** |

### 2.2 Admin team (login required)
| Role | Permissions |
|---|---|
| **Super Admin** | Everything: all stats, products, vendors, orders, users, settings. Only role that can add, edit or remove users and change settings. |
| **Manager** | Dashboard stats, products, categories, vendors, orders. No user management or settings. |
| **Order Staff** | View orders, view slips, **Approve / Reject** orders, add notes. Read-only product view. |
| **Delivery** | See Approved orders, the pickup list per shop and the customer's address. Mark orders **Out for Delivery** and **Delivered**. |

---

## 3. Vendors (Shops, Cafés, Rashu)

Every product belongs to one **vendor**. Vendors have a type: `shop`, `cafe` or `rashu`.

**Shops (9):** Vonamart, Northern Gate, Evernest, Reliance Fresh, Kamanavehi, Zoom Trade, Gas Corner, Fresco Breeze, Marianas
**Cafés (2):** Scrapwood Takeaway, Coffee & Rock Café
**Rashu Products (1):** Goshi MV, covering Goshi MV's own stock plus local island-made goods

Each vendor has a name, slug, type, logo/cover image, short description, opening hours, an active/inactive switch and a display order. Admins can add new shops and cafés later without code changes.

### 3.1 Opening hours (Maldives time, UTC+5)
| Vendor type | Hours | Behaviour outside hours |
|---|---|---|
| Shops & Cafés | **7:00 am – 11:00 pm** daily | Products can still be browsed, but "Add to cart" and checkout are disabled with a "Closed, opens at 7:00 am" badge. Shop/café items already in the cart are flagged and must be removed before checkout. |
| Rashu Products | **24 hours** | Always orderable |

- Hours are stored per vendor, so admins can change a single shop's hours (e.g. Friday prayer break) later.
- Orders placed late at night are approved and delivered from 7:00 am. This is shown at checkout.

---

## 4. Site Map

### 4.1 Public site
```
/                         Home
/shops                    All shops (grid)
/shops/[slug]             Single shop page (its products, search + filters)
/cafes                    All cafés (grid)
/cafes/[slug]             Single café page (its menu/products)
/rashu                    Rashu Products (nationwide delivery badge)
/product/[slug]           Product detail (images, variants, stock, add to cart)
/search?q=                Search across all products, with filters
/cart                     Cart (items grouped by vendor)
/checkout                 Delivery details + delivery type + summary
/order/[orderNo]          Order confirmation + payment instructions + slip upload
/track                    Track order (order number + phone number)
/about, /contact          Static info pages
```

### 4.2 Admin (`/admin`)
```
/admin/login
/admin                    Dashboard (stats)
/admin/orders             Orders list + filters
/admin/orders/[id]        Order detail, slip viewer, status actions, history
/admin/products           Products list
/admin/products/new       Add product
/admin/products/[id]      Edit product (variants, images, stock)
/admin/categories         Categories
/admin/vendors            Shops / Cafés / Rashu management
/admin/delivery           Delivery view (Delivery role landing page)
/admin/users              Admin users + roles (Super Admin only)
/admin/settings           Delivery fees, bank accounts, timeouts, SMS (Super Admin only)
```

---

## 5. Functional Requirements

### 5.1 Home page
- Hero section with the logo, a tagline and a search bar.
- Three main entry cards: **Shops**, **Cafés**, **Rashu Products**.
- Featured / new products row, plus a "Shops on Nellaidhoo" row.
- "How it works" strip: Add to cart → Pay & upload slip → We deliver.
- Footer: contact number, Viber/WhatsApp, location (Hdh. Nellaidhoo), hours.

### 5.2 Browsing, search & filters
- **Global search** in the header on every page. Searches product name, description, category and vendor name, using Postgres full-text search plus partial-match fallback.
- **Filters** (on search, vendor pages and Rashu):
  - Vendor type (Shop / Café / Rashu) and vendor
  - Category
  - Price range (MVR)
  - In stock only
  - Nationwide deliverable (Rashu)
- **Sort:** Relevance, Newest, Price low→high, Price high→low, Name A–Z.
- Pagination or "Load more" (24 products per page).
- Filters are kept in the URL so links can be shared.

### 5.3 Products
| Field | Notes |
|---|---|
| Name, slug, description | Required name |
| Vendor | Required |
| Category (+ optional sub-category) | Required |
| Base price (MVR) | Required |
| Images | 1–6 images, one marked primary |
| Variants | Optional, e.g. Size: S/M/L, Flavour, Weight 500g/1kg. Each variant has its own **price, stock and SKU** |
| Stock | Tracked per product (no variants) or per variant |
| Low stock threshold | Default 5, used for dashboard alerts |
| Status | Active / Hidden |
| Nationwide deliverable | Automatically true for Rashu products |
| Featured | Shows on Home page |

**Product page:** image gallery (swipe on mobile), variant selector (price and stock update on selection), quantity selector capped at available stock, "Add to cart", vendor link, and "Out of stock" state.

### 5.4 Categories
- Admin-managed list, with optional parent category for one level of sub-categories.
- Examples: Groceries, Fresh Produce, Frozen, Beverages, Snacks, Household, Personal Care, Gas & Fuel, Hardware, Food (café), Drinks (café), Local Products (Rashu).

### 5.5 Cart
- Stored in the browser (localStorage), so no login is needed.
- Items **grouped by vendor** with a subtotal per vendor.
- Edit quantity, remove items, and see live stock warnings.
- **Nationwide rule:** if the customer selects a location outside Nellaidhoo, non-Rashu items are flagged and must be removed before checkout.
- Cart icon with item count in the header.

### 5.6 Checkout (guest)
1. **Customer details:** full name, phone number (required, Maldives 7-digit format), email (optional).
2. **Delivery type:**
   | Type | Fields |
   |---|---|
   | **Island doorstep** (Nellaidhoo) | House name / street, landmark notes |
   | **Boat** (Nellaidhoo harbour) | Boat name, boat contact number, notes |
   | **Nationwide** (Rashu only) | Atoll, island, address, receiver name and phone, preferred ferry/cargo notes |
3. **Delivery charge** (amounts editable in Admin → Settings):
   | Delivery type | Charge |
   |---|---|
   | Island doorstep | **MVR 5.00** |
   | Boat | **MVR 15.00** |
   | Nationwide | **Based on freight charge.** Shown as "To be confirmed" at checkout and set by staff after checking the freight cost (see §5.7.1) |
4. **Order summary:** items by vendor, subtotal, delivery charge, **total (MVR)**.
5. Customer accepts the terms and places the order.
   - The order is created with status **Pending**.
   - **Stock is reserved (reduced) immediately.**
   - The customer is taken to `/order/[orderNo]`.

### 5.7 Payment & receipt upload
- The order page shows the bank account details set in Settings, the exact total and the order number to use as the transfer reference. Initial account:
  | Bank | Account name | Account number |
  |---|---|---|
  | Bank of Maldives (BML) | Hamid Rasheed | 7703243837101 |

  Include a "Copy account number" button. More accounts can be added in Settings.
- The customer uploads a receipt (JPG, PNG or WebP, or PDF up to 2 MB).
  - Images are **compressed in the browser** before upload (see §7).
  - Status changes to **Slip Uploaded**.
- The customer can re-upload while status is Slip Uploaded, which replaces the previous slip.
- **Unpaid timeout:** if no slip is uploaded within a set time (default **60 minutes**, editable in Settings), the order is automatically **Rejected** with reason "No payment slip" and the stock is returned.

#### 5.7.1 Nationwide orders: freight-based delivery charge
1. The customer places the order. It is created as **Pending**, with delivery fee "To be confirmed" and stock reserved.
2. The payment page shows "We're checking the freight charge to your island. We'll SMS you the final total." **Slip upload stays locked until the fee is set.**
3. Staff check the freight cost and enter the **delivery fee** on the admin order page. The total is recalculated and logged.
4. The customer gets an SMS with the final total and a payment link. Slip upload unlocks and the unpaid timer starts from this point.
5. From here the normal flow continues: Slip Uploaded → Approved → Out for Delivery → Delivered.
- If no fee is set within **24 hours**, the order appears as an alert on the dashboard.
- The admin orders list has a filter for "Nationwide – fee needed".

### 5.8 Order statuses
```
Pending ──(slip uploaded)──► Slip Uploaded ──(staff)──► Approved ──(delivery)──► Out for Delivery ──► Delivered
   │                              │
   └─(timeout)─► Rejected ◄───────┘ (staff: invalid/incorrect slip)
```
| Status | Set by | Meaning |
|---|---|---|
| Pending | System | Order placed, waiting for payment slip (nationwide: waiting for freight fee first) |
| Slip Uploaded | Customer | Receipt uploaded, waiting for review |
| Approved | Order Staff / Manager / Super Admin | Payment verified, order accepted |
| Rejected | Staff or system | Slip invalid, amount wrong, or timed out. Reason is required. **Stock is returned.** |
| Out for Delivery | Delivery / Admin | Items collected, delivery started |
| Delivered | Delivery / Admin | Handed to the customer (doorstep or boat), or handed to the ferry/cargo for nationwide orders |

- Every status change is saved in **order history** (who, when, note).
- Rejected orders show the reason to the customer and a contact link.

### 5.9 Order tracking (customer)
- `/track`: enter order number + phone number to see a status timeline (Pending → Slip Uploaded → Approved → Out for Delivery → Delivered), items, total, delivery details and any rejection reason.
- The direct link `/order/[orderNo]` also asks for the phone number (last 4 digits) before showing details, to protect privacy.

### 5.10 Notifications
| Channel | When | Notes |
|---|---|---|
| **Tracking page** | Always | Primary source of truth |
| **SMS** | Order placed, Nationwide fee set, Approved, Rejected, Out for Delivery, Delivered | Sent automatically through **Dhiraagu** bulk SMS with sender name **"Goshi MV"** (sender ID must be registered with Dhiraagu). Templates are editable in Settings. Can be switched off in Settings to control cost. All sends are logged. |

**Default SMS templates:**
- Placed: `Goshi MV: Order {orderNo} received. Total MVR {total}. Pay to BML 7703243837101 (Hamid Rasheed) & upload slip: goshimv.com/order/{orderNo}`
- Nationwide fee set: `Goshi MV: Delivery for {orderNo} is MVR {fee}. New total MVR {total}. Pay & upload slip: goshimv.com/order/{orderNo}`
- Approved: `Goshi MV: Payment confirmed for {orderNo}. We're preparing your order.`
- Rejected: `Goshi MV: Order {orderNo} was rejected: {reason}. Call us for help.`
- Out for Delivery: `Goshi MV: Your order {orderNo} is on the way!`
- Delivered: `Goshi MV: Order {orderNo} delivered. Thank you for shopping with us!`
| **Viber / WhatsApp** | Any time | Button on the admin order page opens Viber/WhatsApp with a pre-filled message to the customer (free, staff taps send) |
| **Admin alert** | New slip uploaded | Badge counter in the admin sidebar, plus sound or browser notification on the dashboard |

### 5.11 Delivery workflow
- An Approved order shows a **pickup list grouped by vendor** (e.g. "Vonamart: 3 items, Scrapwood: 2 items") so the delivery person knows where to collect.
- Delivery view on mobile: order cards with customer name, phone (tap to call), delivery type, address or boat name, items and total.
- Buttons: **Start Delivery** → Out for Delivery, then **Mark Delivered** → Delivered.
- Nationwide orders: Delivered means handed to the ferry/cargo. An optional tracking note field (e.g. "Sent on Kulhudhuffushi ferry, 25 Nov") is shown to the customer.

---

## 6. Admin Dashboard

### 6.1 Dashboard stats (landing page after login)
**Top cards (with date filter: Today / 7 days / 30 days / This month / Custom):**
- Total revenue (MVR, Approved + Out for Delivery + Delivered orders)
- Total orders
- Average order value
- **Slips waiting for review** (highlighted, clickable)
- Orders out for delivery now
- Delivered today
- Rejected orders (count and %)
- Low-stock / out-of-stock products

**Charts:**
- Revenue and orders over time (line)
- Orders by status (bar)
- Sales by vendor (bar)
- Delivery type split: Doorstep / Boat / Nationwide
- Top 10 products by quantity and revenue
- Orders by hour of day (busiest times)

**Tables:**
- Latest 10 orders with quick status actions
- Low stock list with an inline "update stock" action

### 6.2 Orders management
- List with search (order no., name, phone) and filters (status, delivery type, vendor, date range).
- Order detail: customer info, items by vendor, totals, **slip viewer** (zoom, open full size), status action buttons allowed for the user's role, internal notes, status history, Viber/WhatsApp button, print/packing slip.
- Admins can edit an order before approval (adjust quantity or remove an out-of-stock item). The total is recalculated and the change is logged.
- Bulk actions: mark selected orders Out for Delivery or Delivered.
- Export orders to CSV.

### 6.3 Products management
- Table with image thumbnail, name, vendor, category, price, stock, status, plus search and filters.
- Add / edit form: details, variants builder (option names + values → generated variant rows with price/stock/SKU), multi-image upload with drag to reorder and set primary, and stock.
- Quick inline edit for price and stock.
- Duplicate product; hide/show; delete (soft delete if the product appears in past orders).
- **CSV import / export** for bulk-loading products from each shop.

### 6.4 Vendors & categories
- CRUD for shops, cafés and Rashu, with logo, cover image, description, active toggle and sort order.
- CRUD for categories with drag-to-sort ordering.

### 6.5 Users (Super Admin only)
- List admin users (name, email, role, active, last login).
- Add user: name, email, role, temporary password or invite email.
- Change role, deactivate or reactivate, and reset password.
- The last Super Admin cannot be removed.

### 6.6 Settings (Super Admin only)
- **Delivery fees:** Island doorstep (default MVR 5), Boat (default MVR 15). Nationwide is set per order (freight-based).
- **Bank accounts:** one or more (bank name, account name, account number, currency), shown on the payment page. Default: BML, Hamid Rasheed, 7703243837101.
- **Opening hours:** default 07:00–23:00 for shops and cafés and 24 hours for Rashu, editable per vendor.
- **Unpaid order timeout:** minutes (default 60).
- **SMS:** on/off, Dhiraagu API credentials (stored server-side only as environment variables), sender name "Goshi MV", message templates.
- **Store info:** phone, Viber/WhatsApp number, opening hours, store open/closed switch (when closed, ordering is disabled with a message).
- **Minimum order amount** (optional).

---

## 7. Images & File Handling

| | Product images | Payment receipts |
|---|---|---|
| Storage | Supabase Storage bucket `product-images` (**public**) | Supabase Storage bucket `receipts` (**private**, viewed through short-lived signed URLs) |
| Database | URL/path saved in `product_images` table | Path saved in `payment_slips` table |
| Format | Converted to **WebP** | Converted to **WebP/JPEG** (PDF kept as is) |
| Compression | **High quality (~85–90%)**, max 1600 px longest side. Visually lossless. A 400 px thumbnail is also generated. | **Strong (~65–70%)**, max 1280 px longest side. Readable but small (target < 300 KB) |
| Max upload | 10 MB original | 10 MB image / 2 MB PDF |
| Where compression happens | In the browser before upload (e.g. `browser-image-compression`), then **direct upload to Supabase Storage** using a signed upload URL | Same |

**Why direct upload:** Vercel serverless functions have a ~4.5 MB request limit, so files go straight from the browser to Supabase Storage rather than through the Next.js server.

- Pages display images with `next/image` (or Supabase image URLs) with lazy loading.
- Deleting a product deletes its images from storage.

---

## 8. Design & Branding

### 8.1 Style
- **Elegant black & white** with a calm **Maldives island** feel.
- Palette: Black `#111111`, White `#FFFFFF`, Off-white sand `#F7F5F0`, Light grey `#E5E5E5`, Mid grey `#6B6B6B`. Optional single accent for status badges only (e.g. soft lagoon teal `#2E8B8B`), kept minimal.
- Island touches drawn as thin black line art: wave dividers between sections, a subtle palm or dhoni outline in the hero and empty states, and a sand-tone background on alternating sections.
- Typography: an elegant serif for headings (e.g. Playfair Display or DM Serif Display) and a clean sans-serif for body/UI (e.g. Inter).
- Generous white space, rounded corners (8–12 px), soft shadows, large tap targets.

### 8.2 Logo
Logo files (transparent PNGs) are in `assets/logo/`. Copy them to `public/` in the Next.js project.

| File | Use |
|---|---|
| `logo-black.png` | Full logo (G-cart mark + "GOSHI mv"), black on transparent. Header, admin login, light backgrounds |
| `logo-white.png` | Same logo in white. Footer, dark sections, image overlays |
| `logo-mark.png` | G-cart mark only, square, transparent. Mobile header, loading spinner, empty states |
| `favicon.ico` | Browser tab icon (16/32/48 px) |
| `icon-192.png`, `icon-512.png` | PWA / Android home-screen icons |
| `apple-touch-icon.png` | iPhone home-screen icon (180 px) |

- Header: `logo-black.png` on white (mobile: `logo-mark.png` + "GOSHI").
- Footer: `logo-white.png` on black.
- Open Graph share image: full logo centred on white, 1200×630.

### 8.3 Responsive & UX
- **Mobile-first**: most customers will order by phone.
- Sticky header with search and cart; bottom "View cart" bar on mobile when the cart has items.
- Skeleton loaders, clear empty states and friendly error messages.
- Accessibility: alt text, keyboard navigation, sufficient contrast (black/white helps here).
- Installable as a PWA (Add to Home Screen), optional.

---

## 9. Technical Architecture

| Layer | Choice |
|---|---|
| Framework | **Next.js 15** (App Router, JavaScript, Server Components + Server Actions) |
| Styling | Tailwind CSS (custom black & white components) |
| Database | **Supabase Postgres** |
| Auth (admin only) | Supabase Auth (email + password) + `profiles` table with role |
| File storage | Supabase Storage |
| Scheduled jobs | Supabase `pg_cron` (unpaid-order timeout every 5 min). Vercel Hobby cron is too limited for this. |
| Charts | Built-in lightweight black & white charts (no extra library) |
| Forms / validation | Plain forms + server-side validation |
| SMS | Server-side API route calling the SMS gateway |
| Hosting | **Vercel** |

### 9.1 Data model (main tables)
```
vendors            id, name, slug, type(shop|cafe|rashu), description, logo_url, cover_url,
                   opens_at, closes_at (null = 24h), is_active, is_sample, sort_order, created_at
categories         id, name, slug, parent_id, sort_order
products           id, vendor_id, category_id, name, slug, description, base_price,
                   stock, has_variants, low_stock_threshold, is_active, is_featured,
                   nationwide, is_sample, search_vector, created_at, updated_at, deleted_at
product_variants   id, product_id, name (e.g. "1kg / Red"), options jsonb, sku,
                   price, stock, is_active
product_images     id, product_id, path, thumb_path, is_primary, sort_order
orders             id, order_no (e.g. GMV-24001), status, customer_name, phone, email,
                   delivery_type(doorstep|boat|nationwide), address jsonb,
                   subtotal, delivery_fee (null = nationwide fee pending), fee_set_at, total,
                   rejection_reason, delivery_note,
                   created_at, updated_at, slip_deadline
order_items        id, order_id, product_id, variant_id, vendor_id, name_snapshot,
                   variant_snapshot, unit_price, qty, line_total
payment_slips      id, order_id, path, mime, size_bytes, uploaded_at
order_status_log   id, order_id, from_status, to_status, changed_by (null = customer/system),
                   note, created_at
profiles           id (= auth.users.id), full_name, role(super_admin|manager|order_staff|delivery),
                   is_active, last_login
settings           key, value jsonb   (delivery fees, bank accounts, timeout, sms, store info)
sms_log            id, order_id, phone, template, status, provider_response, created_at
```

### 9.2 Key logic
- **Place order** runs in one database transaction (Postgres function `place_order`): it validates stock, applies the nationwide-only-Rashu rule, calculates fees from `settings`, reduces stock, and creates the order and items. The server always recalculates prices and never trusts prices sent from the browser.
- **Reject / timeout:** restore stock in a transaction.
- **Order numbers:** readable sequence, e.g. `GMV-` + number.
- **Security (Row Level Security):**
  - Public can read active vendors, categories, products, variants and images.
  - Public **cannot** read orders directly. Order creation, slip upload and tracking go through server actions that check order number + phone.
  - Admin access is checked by role on every admin action and in RLS policies.
  - The `receipts` bucket is private.
- **Rate limiting** on checkout, slip upload and tracking to reduce spam.
- **Price snapshots** in `order_items`, so later price changes don't alter old orders.

### 9.3 Free-tier notes and risks
- **Vercel Hobby plan is for personal, non-commercial use only.** It is fine for building and testing, but plan to move to **Vercel Pro** (or a VPS) before taking real orders.
- **Supabase Free:** 500 MB database, 1 GB storage, and projects **pause after ~1 week of no activity**. With compressed WebP images (~150–300 KB each), 1 GB holds roughly 3,000–5,000 product images. Monitor usage and upgrade to Supabase Pro when needed.
- **SMS costs money** per message. Keep the Settings switch so it can be turned off.

---

## 10. Non-Functional Requirements
- **Performance:** home and listing pages load in under 2.5 s on 4G. Use cached/static rendering for catalogue pages, revalidated when products change.
- **Reliability:** no overselling (stock checked inside the transaction).
- **Security:** HTTPS, RLS on all tables, service keys only on the server, admin password rules, audit log through `order_status_log`.
- **Privacy:** customer phone and address visible only to admin roles. Receipts are never public.
- **SEO:** page titles and descriptions for shops, cafés and products. Open Graph image uses the logo.
- **Browser support:** latest Chrome, Safari (iOS) and Samsung Internet.

---

## 11. Milestones

| Phase | Scope |
|---|---|
| **1. Setup** | Next.js project, Tailwind, Supabase project, schema + RLS, storage buckets, admin auth & roles |
| **2. Admin catalogue** | Vendors, categories, products with variants, image upload + compression, CSV import |
| **3. Storefront** | Home, Shops, Cafés, Rashu, product page, search & filters, cart |
| **4. Checkout & orders** | Checkout, delivery fees, place order transaction, payment page, slip upload, tracking, timeout job |
| **5. Order operations** | Admin orders, approve/reject, delivery view, status log, Viber/WhatsApp button, SMS |
| **6. Dashboard & users** | Stats and charts, users page, settings |
| **7. Launch** | Load sample data (§14), test on phones, deploy to Vercel at goshimv.com, staff training. Hamid then adds and edits real products in the admin panel |

---

## 12. Acceptance Criteria (summary)
- A customer can add items from at least 3 vendors to one cart and check out as a guest.
- The delivery fee changes correctly between Doorstep, Boat and Nationwide.
- A nationwide customer cannot check out with non-Rashu items.
- Stock decreases on order and returns on Reject or timeout. The last unit cannot be sold twice.
- A receipt upload changes status to Slip Uploaded and is visible only to admin roles.
- Each role sees only the actions allowed in §2.2.
- Customers can see every status change on `/track`, and SMS is sent when enabled.
- Uploaded product images display sharp and are WebP. Receipts are under ~300 KB.
- Dashboard numbers match the orders in the database for the selected date range.

---

## 13. Confirmed Details & Open Items

**Confirmed**
- [x] Delivery fees: Doorstep MVR 5, Boat MVR 15, Nationwide by freight charge (set per order)
- [x] Bank account: BML, Hamid Rasheed, 7703243837101
- [x] SMS: Dhiraagu, sender name "Goshi MV"
- [x] Hours: shops & cafés 7:00 am – 11:00 pm, Rashu 24 hours
- [x] Domain: goshimv.com (connect to Vercel through DNS)
- [x] Sample data for launch testing (see §14)
- [x] Logo: transparent PNG set in `assets/logo/` (see §8.2)

**Still open**
- [ ] Dhiraagu bulk SMS account, API access and sender ID registration (Hamid to provide later; build SMS with the Settings switch OFF until then)
- [ ] Real product lists and photos: **after the site is ready**, added and edited by Hamid through the admin panel or CSV import. The site launches with the sample data.

---

## 14. Sample Data (seed)

Placeholder data for building and testing, in the `seed/` folder. The same CSV format is used by the admin **CSV import** (§6.3), so real products can later be loaded the same way.

| File | Contents |
|---|---|
| `seed/vendors.csv` | All 12 vendors (9 shops, 2 cafés, Goshi MV Rashu) with type, description, hours, logo and cover image URLs |
| `seed/categories.csv` | 18 categories |
| `seed/products.csv` | 61 sample products (about 5 per vendor) with price, stock, variants, nationwide flag, featured flag and image URL |

**Format notes**
- `variants` column: `OptionName:Value=Price|Value=Price` (e.g. `Weight:1kg=32|5kg=150`). Each variant gets its own price. The row's `stock` is copied to each variant on import.
- `image_url`: random placeholder photos from `picsum.photos` (seeded by product slug, so each product always shows the same photo). On import, the seed script downloads each image, compresses it to WebP and uploads it to the `product-images` bucket, following §7.
- **The site is built and first deployed with this sample data and its sample images.** Products, prices and stock are examples only. Hamid replaces them with real products through the admin panel once the site is ready. The admin should have a "Delete all sample data" action, or sample rows should be tagged with `is_sample = true`.
