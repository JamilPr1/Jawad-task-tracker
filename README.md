# Jawad Time Tracker

A consulting task + time tracker with two logins (**Jawad** the consultant and **Client** the reviewer), per‑task notes with image/file attachments, desktop notifications, a live invoice with PDF export, and **optional realtime cloud sync** via Supabase.

- **No backend configured?** The app runs fully in the browser (localStorage) and syncs across tabs of the same browser.
- **Supabase configured?** Data is saved to the cloud, never lost, and synced across devices in realtime. A status badge in the header shows `Cloud synced` / `Saving…` / `Offline` / `Local only`.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Default logins (change them under **Settings** after signing in as Jawad):

- Jawad: `jawad123`
- Client: `client123`

## Enable realtime cloud sync (Supabase)

This makes data persistent and shared across devices in realtime.

1. Create a free project at [supabase.com](https://supabase.com).
2. In the project, open **SQL Editor → New query**, paste the contents of
   [`supabase-schema.sql`](./supabase-schema.sql), and click **Run**.
3. Open **Project Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable** key (`sb_publishable_…`) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
     (older projects can use the **anon public** key as `NEXT_PUBLIC_SUPABASE_ANON_KEY` instead)
4. Create a `.env.local` file in this folder (copy from `.env.example`):

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your-key
   ```

5. Restart the dev server (`npm run dev`). The header badge should read **Cloud synced**.

To test realtime: open the app on two devices (or two browsers), sign in, and add
a task or note on one — it appears on the other within a second, with a chime and
notification.

## Deploy to Vercel

1. Push this project to a Git repo and import it at [vercel.com/new](https://vercel.com/new).
2. In the Vercel project → **Settings → Environment Variables**, add the same two
   variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
3. Deploy. The same Supabase project keeps your local and deployed apps in sync.

## Notes & limits

- Attachments are limited to **3 MB each, 5 per note**. Without Supabase they live in
  localStorage (a few MB total); with Supabase they are stored in the shared row.
- Conflict handling is **last‑write‑wins** on a debounce, which is fine for two users.
- Access is gated by the in‑app passwords. The Supabase anon key allows read/write to
  the shared row, so treat the deployment URL and keys as private. Add real auth if you
  need stronger guarantees.
- Use **Settings → Data & backup** to download/restore a JSON backup at any time.
