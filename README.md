# Goshi MV — Setup Guide

The online shop for Hdh. Nellaidhoo: storefront, cart, checkout with bank-receipt upload, order tracking and a full admin panel.

Built with **Next.js** (website), **Supabase** (database, logins, image storage) and **Vercel** (hosting).

You don't need to write any code. Follow these steps in order. Setting up the first time takes about 30–45 minutes.

---

## What's in this folder

| Folder / file | What it is |
|---|---|
| `app/` | All website pages (storefront + `admin/`) |
| `components/` | Reusable parts (header, product card, cart…) |
| `lib/` | Helpers (database connection, SMS, image compression) |
| `public/` | Logo and icons |
| `supabase/schema.sql` | Creates the database. Run once. |
| `supabase/seed.sql` | Loads the sample shops and 61 sample products |
| `seed/*.csv` | The same sample data as spreadsheets |
| `assets/` | Original logo files |
| `PRD.md` | The product requirements document |
| `.env.example` | Template for your secret keys |

---

## Step 1: Install Node.js (one time)

1. Go to **https://nodejs.org** and download the **LTS** version for Windows.
2. Run the installer and click Next until it finishes (keep the default options).

## Step 2: Create the Supabase database (free)

1. Go to **https://supabase.com** → **Start your project** → sign in (GitHub or email).
2. Click **New project**:
   - Name: `goshimv`
   - Database password: create a strong one and **save it somewhere safe**
   - Region: **South Asia (Mumbai)** (closest to the Maldives)
3. Wait about 2 minutes for the project to be ready.

### 2a. Create the tables
1. In the left menu click **SQL Editor** → **New query**.
2. Open `supabase/schema.sql` from this folder in Notepad, select all, copy, paste into Supabase and click **Run**.
   You should see "Success". (A note about `pg_cron` is fine; see Step 2d.)
3. Click **New query** again, paste everything from `supabase/seed.sql`, and click **Run**.
   This adds the 12 shops/cafés and 61 sample products.

### 2b. Copy your keys
1. Go to **Project Settings** (gear icon) → **API** (it may be called **API Keys** or **Data API**).
2. You need three values:
   - **Project URL**, e.g. `https://abcd1234.supabase.co`
   - **anon / public** key (may be called **publishable** key)
   - **service_role** key (may be called **secret** key). ⚠️ This one is secret. Never share it.

### 2c. Create your Super Admin login
1. Left menu → **Authentication** → **Users** → **Add user** → **Create new user**.
2. Enter your email and a password, tick **Auto Confirm User**, and click Create.
3. Go back to **SQL Editor** → **New query**. Paste this (change the email to yours) and click **Run**:

```sql
insert into public.profiles (id, email, full_name, role)
select id, email, 'Hamid Rasheed', 'super_admin' from auth.users
where email = 'YOUR-EMAIL@example.com';
```

You can add more staff later from the admin panel (**Users** page).

### 2d. Turn on auto-cancel for unpaid orders (recommended)
Orders without a receipt are cancelled automatically after 60 minutes. To make this run in the background:
1. Left menu → **Database** → **Extensions** → search **pg_cron** → turn it **on**.
2. **SQL Editor** → **New query** → paste and **Run**:

```sql
select cron.schedule('goshi-expire-unpaid', '*/5 * * * *', 'select public.expire_unpaid_orders()');
```

(Even without this, the website cancels expired orders whenever someone opens an order or the admin panel.)

## Step 3: Add your keys to the project

1. In this folder, make a copy of `.env.example` and name the copy **`.env.local`**.
   (In File Explorer, turn on View → Show → **File name extensions** so you can see the full name.)
2. Open `.env.local` in Notepad and fill in:

```
NEXT_PUBLIC_SUPABASE_URL=https://abcd1234.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your anon / publishable key
SUPABASE_SERVICE_ROLE_KEY=your service_role / secret key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Leave the Dhiraagu lines empty for now.

## Step 4: Run the website on your computer

1. Open this folder in File Explorer, click the address bar, type `cmd` and press Enter. A black window opens.
2. Type this and press Enter. It downloads the building blocks and takes a few minutes the first time:
   ```
   npm install
   ```
3. Then type:
   ```
   npm run dev
   ```
4. Open **http://localhost:3000** in your browser. That's your shop.
   The admin panel is at **http://localhost:3000/admin**.

To stop the site, press `Ctrl + C` in the black window. To start it again, run `npm run dev`.

### Quick test
1. Add products from two different shops to the cart → Checkout → Island doorstep → Place order.
2. Upload any image as the receipt.
3. Go to `/admin` → Orders → open the order → **Approve** → **Start delivery** → **Mark delivered**.
4. Open the customer's order link again and see the status timeline update.

---

## Step 5: Put it online (Vercel + goshimv.com)

1. Create a free account at **https://github.com** and install **GitHub Desktop** (desktop.github.com).
2. In GitHub Desktop: **File → Add local repository** → choose this folder → "create a repository" → **Publish repository** (keep it **Private**).
   `.env.local` is never uploaded, because it's listed in `.gitignore`.
3. Go to **https://vercel.com** → sign in with GitHub → **Add New → Project** → import `goshimv`.
4. Before clicking Deploy, open **Environment Variables** and add the same 4 values from `.env.local`, but set
   `NEXT_PUBLIC_SITE_URL` = `https://goshimv.com`
5. Click **Deploy**. After about 2 minutes you get a link like `goshimv.vercel.app`.
6. Connect your domain: Vercel project → **Settings → Domains** → add `goshimv.com` and follow the instructions. They tell you which DNS records to add where you bought the domain.

Whenever you change code and push it with GitHub Desktop, Vercel updates the site automatically.

> **Note:** Vercel's free Hobby plan is for non-commercial use. It's fine while you test, but upgrade to **Vercel Pro** before taking real orders. Supabase's free plan pauses a project after about a week with no visits. Visiting the site or admin wakes it, or upgrade to Supabase Pro once you're live.

---

## Using the admin panel

| Page | What you do there |
|---|---|
| **Dashboard** | Revenue, orders, slips to review, sales by shop, top products, low stock |
| **Orders** | Review slips, approve / reject, set nationwide delivery charges, edit items, export CSV |
| **Delivery** | Pickup list per shop; start delivery / mark delivered (works well on a phone) |
| **Products** | Add / edit products, options (sizes, weights), photos, stock; CSV import/export |
| **Categories** | Add, rename, reorder categories |
| **Shops & Cafés** | Logos, cover photos, opening hours, add new shops |
| **Users** | Add staff with roles: Super Admin, Manager, Order Staff, Delivery |
| **Settings** | Delivery fees, bank accounts, store contact info, SMS, pause orders, delete sample data |

### Order flow
`Pending` → customer uploads slip → `Slip Uploaded` → staff **Approve** → `Approved` → **Start delivery** → `Out for Delivery` → **Mark delivered** → `Delivered`.
Staff can **Reject** a Pending or Slip Uploaded order with a reason; the stock goes back automatically.

**Nationwide orders:** these arrive with the delivery charge "To be confirmed". Open the order, enter the freight charge and save. The customer can then pay and upload the slip (and gets an SMS if SMS is on).

### Replacing the sample products
1. Add your real products (one by one, or with **Import CSV** using the same columns as `seed/products.csv`).
2. Settings → **Delete sample data** → type `DELETE`.
3. Upload real logos and cover photos under **Shops & Cafés**.

### Turning on SMS (Dhiraagu)
When you get your Dhiraagu Bulk SMS API details:
1. Add them to `.env.local` and to Vercel's Environment Variables:
   `DHIRAAGU_SMS_API_URL`, `DHIRAAGU_SMS_API_KEY`, `DHIRAAGU_SMS_USERNAME`
2. Admin → Settings → tick **Send SMS automatically**.
3. Place a test order and check the **SMS log** on the order page.
   If Dhiraagu needs a different request format, only the `fetch` part in `lib/sms.js` needs changing.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `'npm' is not recognized` | Restart your computer after installing Node.js |
| Pages show errors about Supabase | Check the 3 keys in `.env.local` (no spaces or quotes), then stop and run `npm run dev` again |
| Can't log in to admin | Make sure you ran the SQL in Step 2c with the exact same email |
| "This account does not have admin access" | Same as above. The profile row is missing or deactivated |
| Images or receipts won't upload | Check that `schema.sql` ran fully (it creates the `product-images` and `receipts` storage buckets) |
| Site works locally but not on Vercel | Check the Environment Variables in Vercel, then **Redeploy** |
