# FattorIA Online Accounts, Ranking & Admin Setup (Supabase — Free Tier)

Both the student game (`index.html`) and the password-protected teacher Admin Ranking site (`admin.html`) are hosted on GitHub Pages and share one free Supabase database.

Until `SUPABASE_URL` and `SUPABASE_ANON_KEY` are filled in inside `js/config.js`, both pages run cleanly in **local preview mode** (using browser `localStorage`, with default preview admin password `FATTORIA`) so you can test every screen right away.

## 3-Minute Setup to Go Live Online

1. **Create a free Supabase project** at https://supabase.com (choose an EU region like Frankfurt).
2. **Run the SQL schema once:**
   - Open **SQL Editor → New query** in Supabase.
   - Paste the entire contents of [`supabase_schema.sql`](supabase_schema.sql).
   - On line 22, replace `'CAMBIA-QUESTA-PASSWORD'` with your secret teacher password for `admin.html`.
   - Click **Run**.
3. **Connect GitHub Pages:**
   - In Supabase, open **Project Settings → API** and copy:
     - **Project URL** (`https://xxxxx.supabase.co`)
     - **anon public key** (`eyJ...`)
   - Paste both into `js/config.js` (`SUPABASE_URL` and `SUPABASE_ANON_KEY`), commit, and push to `main`.

## How Security Works
- Row-Level Security is enabled and direct table reads/writes on `players` and `admin_config` are **revoked** from `anon`.
- Students can only read the public `board` view (no PIN hashes, no player UUIDs) and interact via `SECURITY DEFINER` RPCs:
  - `register_player`: hashes the 4-digit PIN with bcrypt (`pgcrypto`).
  - `login_player`: verifies animal name + 4-digit PIN to restore full saved progress on another device.
  - `sync_player`: syncs progress using the device's secret `player_id` UUID, and automatically pulls down any teacher edits (`admin_rev`).
- Teacher admin RPCs (`admin_list_players`, `admin_update_player`, `admin_delete_player`) check your password against the bcrypt hash in `admin_config` **server-side** — the password is never stored in the browser code.
- If you ever want to change the admin password later, run:
  ```sql
  update public.admin_config set pass_hash = crypt('NUOVA-PASSWORD', gen_salt('bf')) where id = 1;
  ```
