# Viharasetu

Website and back office for **Viharasetu** ("From Aastha to Eternal Anubhav"), a travel-planning
brand for India-focused pilgrimage and leisure packages.

| | |
|---|---|
| Public site | **[viharasetu.co.in](https://viharasetu.co.in)** |
| Admin portal | [admin.viharasetu.co.in](https://admin.viharasetu.co.in/) — **its own repo:** [manirajdeva/viharasetu_admin](https://github.com/manirajdeva/viharasetu_admin) (edit and deploy it there, not here) |
| API | [viharasetu-api.onrender.com](https://viharasetu-api.onrender.com/health) (`/health` returns `{ ok: true }`) |

## How it fits together

```
 Browser
   │
   ▼
 viharasetu.co.in ── GitHub Pages, static HTML/CSS/JS from this repo's `main` branch
   │  index.html contact form ─┐
   │  admin/ portal ───────────┤  GET / POST  /exec
   │                           ▼
   │           viharasetu-api.onrender.com ── backend/  (Node 18+, Express, mysql2)
   │                           │
   │                           ▼
   │           TiDB Cloud Serverless ── MySQL-compatible database, the system of record
```

- **Frontend:** plain HTML/CSS/JavaScript, with no framework, build step, or bundler. The admin
  portal also loads Chart.js, SheetJS (xlsx) and jsPDF from CDNs at runtime.
- **Backend:** a Node.js + Express + MySQL API in [`backend/`](backend/). It serves both the public
  contact form and the admin portal. For setup, the API reference, and migrations, see
  [`backend/README.md`](backend/README.md).
- **Legacy:** this used to run on Google Apps Script + Google Sheets
  ([`google-apps-script/Code.gs`](google-apps-script/Code.gs)). That backend is retired, and the file
  is kept only as a reference. The new API still uses the old `/exec` request/response shape, so the
  frontend barely changed.

## Quick start (local)

You need **Node 18+**. Python is optional. Nothing needs installing for the frontend or the mock
server, because both have zero dependencies.

### Admin portal against the mock API (fastest, fully offline)

```bash
node mock-server/server.js          # mock API  → http://localhost:3001/exec
node mock-server/static-server.js   # site      → http://localhost:5500  (PORT=5501 node … to change it)
```

The admin portal now lives in the separate `viharasetu_admin` repo. To try it locally with the mock API, run
`node mock-server/server.js` here, serve that repo's folder on any static server (for example
`python -m http.server 5501` inside it), open `http://localhost:5501/` and log in as **`admin` / `admin123`**.

- `admin/js/api.js` switches to `http://localhost:3001/exec` automatically when the page is served
  from `localhost` / `127.0.0.1`. A console line says which backend is active.
- The mock starts with sample data (10 enquiries, 5 suppliers, 4 bookings, 5 payments). It keeps the
  same envelope, auto-generated IDs, payments math, and admin/employee role rules as the real API.
  The data lives only in memory, so restarting `server.js` resets it.
- `?api=live` / `?api=mock` on any admin page overrides the automatic choice. The choice is remembered
  in `localStorage`. Using `live` from localhost only works if the API's `CORS_ORIGINS` includes your
  local origin.

### Admin portal against a real database

Run the real backend instead of the mock. Setup is in [`backend/README.md`](backend/README.md#local-run).
It also listens on **:3001**, so the portal on localhost uses it with no code changes. Add
`http://localhost:5500` to `CORS_ORIGINS` in `backend/.env`.

### Public site only

```bash
node mock-server/static-server.js   # http://localhost:5500
# or any static server, e.g.
python -m http.server 8000          # http://localhost:8000
```

The homepage contact form always posts to the **live** API (`scriptUrl` in `index.html`). The API
rejects origins that aren't in its CORS allowlist, so submitting the form from a local copy normally
fails. That is expected.

## Repository layout

```
index.html                     Homepage: hero slideshow, Signature Journeys (story + enquiry popups),
                               packages, testimonials, contact form, opening plane intro
feedback.html                  Traveler feedback page (mailto + WhatsApp links, no backend)
js/airplane-loader.js          Blueprint airplane loading overlay (window.AirplaneLoader), used by every page
admin.html                     Redirect stub → https://admin.viharasetu.co.in/ (so old bookmarks keep working)
CNAME                          GitHub Pages custom domain (viharasetu.co.in)
.nojekyll                      Disables Jekyll processing on GitHub Pages

(admin portal)                 Moved to the viharasetu_admin repo (https://admin.viharasetu.co.in). The files below,
                               written as admin/..., are now in that repo, not here.
  index.html                   Login page: sunset brand panel + sign-in form, plane / parachute animation
  css/login-premium.css        Login page styles
  portal.html                  App shell: sidebar + all views
  css/admin.css                Portal design system
  js/api.js                    API wrapper: picks live vs mock backend, attaches the session token
  js/auth.js                   sessionStorage session, page guard, logout
  js/utils.js                  Toasts, confirm dialog, formatting, phone validation, pagination, exports
  js/shell.js                  Sidebar, routing, shared form modal, Profile, makeSheetModule() table factory
  js/dashboard.js              Bookings / Payments dashboards (stat cards + Chart.js)
  js/{enquiries,suppliers,bookings,payments,supplier_ments,expenses,reports}.js   Per-view modules built on the factory
  js/account.js                Account Statement: a ledger computed from profit, investments, expenses, withdrawals
  js/itinerary.js              Itinerary Preparation: pasted itinerary text → branded A4 PDF (jsPDF, in the browser)
  fonts/                       Noto Sans Regular/Bold TTF (+ OFL licence) embedded in itinerary PDFs for ₹ and accents
  js/users.js                  User management (admins only)

backend/                       Node/Express + MySQL API. See backend/README.md
  src/                         server, config, db pool, auth, IDs, mappers, validation, routes/, services/
  migrate/schema.sql           CREATE TABLE for every table (fresh databases)
  migrate/YYYY-MM-DD-*.js      Incremental, idempotent migrations for existing databases
  migrate/seed-admin.js        Create / reset a portal login
  migrate/import-from-sheets.js  One-off Google Sheets CSV → MySQL importer

mock-server/                   Local-dev only, not deployed
  server.js                    In-memory mock of the API on :3001
  static-server.js             Static file server for the repo root on :5500 (override with PORT)

destinations/
  destinations-common.css      Shared stylesheet for most package pages
  gallery-lightbox.js          Opens gallery photos in an in-page popup
  itinerary-modal.js           "View itinerary" modal on package pages
  All_packages/
    Explore_Destination.html   Destinations hub: every package as a filterable card grid
    All_packages.html          Older copy of the hub; no page links to it
    <STATE_NAME>/*.html        One detail page per package

images/                        Site imagery (images/Travel_pngs/small/ = nav-strip monument icons)
pdf_files/                     Downloadable PDFs (the "About" brochure)
google-apps-script/Code.gs     LEGACY Apps Script backend, reference only
refactor_css.py, update_all_packages_css.py   Old one-off bulk-edit scripts (see below)
```

## Public site

### Features

- **Page loader:** every public page includes `js/airplane-loader.js` with `data-page-load` as the
  first element in `<body>`. The blueprint airplane covers the page until the browser's `load` event:
  at once on the first page of a visit, on later pages only if loading takes over 0.8 s. A
  "Continue to site" button appears after 7 s, and it always closes by 15 s. It honours
  `prefers-reduced-motion`. New pages need the same `<script … data-page-load>` line.
- **Explore India hub** (`Explore_Destination.html`): every package as a card. On load, a script sorts
  the cards alphabetically by their `data-state` and computes the "N destinations found" count, so the
  order in the HTML doesn't matter. Visitors can narrow the grid with a search box and the **Season** /
  **State** filters. Every word typed must appear in a card's name, tagline, state, or the stops in its
  page name. The filters read each card's `data-seasons` and `data-state`. "Clear filters" resets all
  three.
- **Animated monument-train nav strip**: a scrolling row of monument icons plus an inline SVG train in
  the sticky header of the homepage and the hub. It animates with `transform: translateX()` rather
  than `left` so it stays smooth on mobile.
- **Liquid-glass buttons**: the "Home" and "Back to Destinations" buttons on package pages use
  `backdrop-filter: blur()` with a translucent gradient.
- **Video banner** on package pages: the Viharasetu launch video (`images/viharasetu_logo_launch_new.MP4`)
  plays muted and looped behind the Home/Back buttons, title and intro. Its first frame
  (`images/viharasetu_logo_launch_poster.jpg`) shows while it loads and for visitors who prefer reduced
  motion. Two pages play their own video instead: Varanasi (`images/Varanasi/varanasi.mp4`) and Spiti
  Valley (`images/bannervideos/spiti-720p.mp4`, a trimmed 720p/30 fps silent web copy of the footage).
- **Gallery lightbox** and **itinerary modal** on package pages (`destinations/*.js`).
- **Signature Journeys** (homepage): journey cards for Varanasi & Sarnath, the Himachal Hill Trail,
  and the Kerala Ayurveda Retreat. A Ladakh card is commented out in `index.html`, ready to bring
  back. Each card has two buttons:
  - **Get Peace** opens a travel-story popup. The stories live in the `stories` object in
    `index.html`, keyed by the card's `data-journey`. A card with no story opens the enquiry form
    instead.
  - **Enquire** opens an enquiry form pre-filled with that journey.
- **Enquiry forms**: the homepage contact form and the journey "Enquire" popup both ask for the
  following:
  - name and email
  - phone: a `+91` / `+977` code plus the number, sent as `"+<code> <number>"`
  - destination and travel dates
  - number of people (1–999)
  - hotel preference (3 / 4 / 5 Star)
  - optional special requests (flights, celebrations, meals…)

  Both forms submit through `sendEnquiry()` in `index.html`. The API creates a `New` enquiry, and the
  visitor sees their Enquiry ID (e.g. `VH-20260911-01`). Each submission is also logged in the
  `site_enquirys` table with its timestamp and `source`. If the API rejects a field, the visitor sees
  the reason (for example "Enter a valid phone number.").
- **Opening intro**: when the homepage opens, the Viharasetu plane (`images/intro-plane.webp`, a
  cut-out of the airplane photo) flies across a sky-blue scene with drifting clouds while the name,
  an arched bridge and the tagline appear. It runs for 4 s (3.5 s plus a 0.5 s fade) and has a **Skip**
  button. It plays once per browser session (`sessionStorage` key `vh_intro_seen`); add `?intro` to the
  URL to see it again. It honours `prefers-reduced-motion`. It replaces the blueprint page loader on the
  homepage only. To remove it, delete the `vhIntro` block at the top of `<body>` in `index.html` and
  `images/intro-plane.webp`. The winter promo popup has been retired.

### Destination packages

Package pages are grouped by state under `destinations/All_packages/`:

| State | Packages |
|---|---|
| Andhra Pradesh | Vizag & Araku Valley |
| Arunachal Pradesh | Tawang |
| Delhi | Delhi–Mathura–Vrindavan–Agra |
| Goa | North Goa–South Goa, North Goa–South Goa–Dudhsagar |
| Himachal Pradesh | Shimla–Manali–Kasol, Spiti Valley |
| Jammu & Kashmir | Gulmarg, Pahalgam, Sonmarg, Srinagar, Vaishno Devi |
| Karnataka | Coorg, Hampi, Mysore |
| Kerala | Alleppey, Munnar, and combined Kochi–Munnar–Thekkady–Alleppey(–Kovalam–Thiruvananthapuram) tours |
| Ladakh | Leh–Ladakh |
| Lakshadweep | Lakshadweep |
| Puducherry | Pondicherry |
| Rajasthan | Jaipur–Jodhpur–Jaisalmer–Udaipur–Pushkar–Mount Abu |
| Tamil Nadu | Ooty, Temple Trail |
| Uttarakhand | Chardham, Kedarnath–Badrinath, Rishikesh(–Haridwar), Tungnath–Chandrashila, Valley of Flowers |
| Uttar Pradesh | Agra, Varanasi |

### Adding a package page

1. Copy a page that uses the shared stylesheet (for example `KARNATAKA/hampi.html`) to
   `destinations/All_packages/<STATE_NAME>/<slug>.html`, and replace its content. Put its photos
   under `images/<Place>/`.
2. Keep its `<link … destinations-common.css?v=N>` at the **same `N`** as the other pages (currently `14`).
3. Add a card to `Explore_Destination.html`:
   `<a class="dest-card" href="<STATE_NAME>/<slug>.html" data-state="…" data-seasons="Winter,Summer">`.
   It can go anywhere in the grid, because the sort and the count are handled automatically.
4. Add it to the table above.

### Shared styles and caching

- Most package pages link `destinations-common.css`. The exceptions are the five Jammu & Kashmir
  pages and three Uttarakhand pages (`kedarnath-badrinath`, `rishikesh-haridwar`,
  `tungnath-chandrashila`), which carry their own copy of the styles inline. When you change shared
  button, header, or gallery styling, update both.
- **Cache busting:** each page references the stylesheet as `destinations-common.css?v=N`. Whenever
  you edit that file, bump `N` on **all** pages that use it, or browsers keep serving the old copy.

## Admin portal

Sidebar sections: **Dashboard** (a dropdown switches between the Bookings and Payments dashboards),
**Enquiries**, **Suppliers**, **Bookings**, **Payments**, **Supplier Payments**, **Expenses**,
**Account Statement**, **Reports**, **Itinerary Preparation**, **Users** (admins only), and **Profile**.

- Every table has search, sort, and pagination, plus CSV / Excel / PDF export.
- The open page is kept in the address (`portal.html#itinerary`), so a reload reopens it.
- **Loading:** `Utils.showLoading()` / `hideLoading()` show the blueprint airplane loader
  (`js/airplane-loader.js`) while the portal fetches its data — only if that takes over 0.3 s. After
  8 s it explains that the server may be waking up; if loading fails it shows the error with
  **Try again** / **Continue**.
- The portal loads all its data with a single `bootstrap` call on open, and **Refresh** reloads it.
  Moving between sections makes no further requests.
- Picking an **Enquiry ID** in Bookings or Payments fills in Customer, Destination, and Travel Dates
  from that enquiry (and, in Bookings, Pax from its number of people).
- **Enquiries** include the website forms' No. of People, Hotel Preference, and Special Requests.
  All three are optional when an enquiry is added in the portal (for example, one taken by phone).
- **Payments:** the server assigns each payment a `PMT-000001`-style ID and an instalment number
  within its enquiry. It works out *Pending Amount* as Total − Σ Amount Paid (grouped by Enquiry ID,
  or by Customer when the ID is blank) and rejects overpayments. The toolbar can filter by Enquiry ID
  and can show only the latest payment per enquiry.
- **Enquiries** also have a **Confirmed** status and a **Referred by** field. Saving an existing enquiry
  with its status changed to **Booked** opens the Add Booking form pre-filled from it (Enquiry ID,
  customer, destination, travel dates, pax), unless a booking already exists for that Enquiry ID.
- **Enquiry ID popup:** on Bookings and Supplier Payments, the Enquiry ID is a link that opens
  everything on file for it: the enquiry, its bookings, and its payments.
- **Supplier Payments** (`supplier_ments` table): one row per enquiry holding Customer Name, Supplier
  Name, Total Amount and Package Cost. The API derives **Profit = Total Amount − Package Cost** on
  every save. A second row for the same Enquiry ID is rejected. Created and Updated dates are set by
  the server.
- **Expenses:** date, category (Website, Travel, Cards & Posters, Others), description, amount, paid
  by (Devamani Raju, Satya, Sirisha, Viharasetu_account) and notes, with a Total expenses box that follows the search.
- **Account Statement:** a ledger computed from other sheets; no balance is typed in. Credits are
  profit from Supplier Payments (counted once the Payments for that Enquiry ID add up to its Total
  Amount) and partner investments. Debits are expenses and partner withdrawals. The cards show My
  balance, Profit earned, Invested, Expenses, Withdrawn and Pending profit (profit on trips not yet
  fully paid, kept out of the balance). Investments and withdrawals are added on this page
  (`partner_transactions` table). A By partner table shows invested, expenses paid and withdrawn.
  Partner names come from the lists in `admin/js/expenses.js` (`PARTNERS`).
- **Itinerary Preparation:** paste up to 500 lines of itinerary text and preview or download it as an
  A4 PDF with the logo top-left on every page, an optional faint logo watermark (10% opacity, behind the
  text, on by default), "Page X of Y" and the Viharasetu contact footer. It only
  formats; it never rewrites. Day headings in any common form (`Day 1`, `DAY 01`, `Day-1:`,
  `1st Day (Mon, 11 Jan)`, `## Day 1 – …`) become bold bands; known sections (Stay Distribution,
  Inclusions, Terms and Conditions, …) become headings; bullets from Word, WhatsApp, PDFs and Markdown
  are unified; `**bold**` is honoured and hard-wrapped lines are rejoined. The first line becomes the
  title when it reads like one. **Customer name** is required; the download is named
  `Itinerary_<Customer_Name>.pdf`. The footer is centred and its phone, email, website, Instagram and
  LinkedIn entries are clickable. Before every preview or download, the words and numbers of the PDF are
  checked against the input in order, and nothing is generated if they differ. An optional **Enquiry
  ID** looks up the enquiry and fills **Customer name** (first letters capitalised) for "Prepared for"; the ID itself
  is not printed. Runs entirely in the browser (jsPDF + bundled Noto Sans); no API calls.
- **Phone fields** take a country code (India `+91` or Nepal `+977`) plus a number, and are stored as
  `"+91 9876543210"`. The same two codes are offered on the public contact form. For `+91`, the number
  must be a 10-digit Indian mobile. Other codes accept 6–14 digits. Older records saved with a
  different code keep it when edited. On the public website forms, the API drops a leading `0` or
  `91` that visitors type before an Indian mobile (`+91 06363895647` → `+91 6363895647`).

### Roles

Accounts are either `admin` or `employee`. The server enforces the rules; the UI only hides the
buttons.

| | admin | employee |
|---|:-:|:-:|
| View every section, add / edit / delete entries | ✓ | ✓ |
| Manage users (Users section) | ✓ | — |
| Edit own profile / password | ✓ | ✓ |

Employees see no Users page, and the server refuses the user-management actions for them.

**Active / inactive:** under **Users**, an admin can **Deactivate** an account. It is signed out at
once and cannot log in ("This account is inactive") until it is activated again. The state lives in
`admins.active` (added automatically on API start-up; `backend/migrate/2026-10-16-add-admins-active.js`
does the same by hand). At least one **active** admin must always exist, and no one can deactivate
or delete their own account.

### Logins and sessions

- Logging in returns a session token that expires after **6 hours**. It is kept in `sessionStorage`,
  so closing the tab ends the session. An expired token sends the user back to the login page.
- The login page (`admin/index.html`) shows the plane taking off while the credentials are checked,
  "Welcome aboard" on success, and a parachute with the error message on failure. The artwork is in
  `images/Login_images/` (`Fly.PNG` background, `viharasetu-plane.webp`, `parachute.png`, `admin-logo.jpg`).
- Passwords are stored as bcrypt hashes. There is **no self-service password reset**: "Forgot
  password?" tells the user to ask an admin, who resets it under **Users → Edit**.
- To create the first admin, or to recover when no admin can log in, run
  `npm run seed-admin -- <username> <password>` in `backend/` (see
  [`backend/README.md`](backend/README.md#accounts)).

## Branching and deployment

1. **Work on the `viharasetu` branch.** It is the working/staging branch, and `main` is what gets
   deployed.
2. **Stage explicit paths only; never run `git add -A` or `git add .`** This repo is **public**, and
   local working copies have held untracked secrets such as database credentials.
3. When a change is verified, merge it into `main` and push:

   ```bash
   git checkout viharasetu
   git add path/to/changed-file another/file
   git commit -m "Describe the change"
   git push origin viharasetu

   git checkout main
   git merge --ff-only viharasetu
   git push origin main
   git checkout viharasetu
   ```

4. Pushing to `main` deploys:
   - **Frontend:** GitHub Pages rebuilds the site automatically. Check progress with
     `gh run list --limit 5` or `gh api repos/manirajdeva/viharasetu_website/pages/builds/latest`.
   - **Backend:** the Render web service `viharasetu-api` builds `backend/` from `main`.
5. **Schema changes** don't deploy themselves. Add a dated migration under `backend/migrate/`, run it
   once against the production database, and update `schema.sql` too (see
   [`backend/README.md`](backend/README.md#database-migrations)).

The API URL is set in two places. If the backend ever moves, update both:
`PRODUCTION_SCRIPT_URL` in `admin/js/api.js` and `scriptUrl` in `index.html`.

## Releases

Each release is an annotated `vMAJOR.MINOR.PATCH` tag on `main` with a matching
[GitHub Release](https://github.com/manirajdeva/viharasetu_website/releases) that lists what was
added and changed. The current release is **v3.10.0** (2026-10-16).

- **MAJOR**: a platform change. For example, v3.0.0 moved the backend from Google Sheets to MySQL.
- **MINOR**: new features, such as new form fields or homepage sections.
- **PATCH**: fixes only.

To cut a release once the changes are on `main`:

1. Update the "current release" line above as part of the final commit.
2. Tag `main` and publish the release:

   ```bash
   git checkout main && git pull
   git tag -a v3.2.1 -m "v3.2.1 — Short title"
   git push origin v3.2.1
   gh release create v3.2.1 --title "v3.2.1 — Short title" --notes-file notes.md
   git checkout viharasetu
   ```

## Operations notes

- **Cold starts:** Render's free tier puts the API to sleep after ~15 minutes idle, and the next
  request then takes ~50 s. An UptimeRobot monitor pings `/health` to keep it awake. If the portal or
  contact form is suddenly slow, check that monitor first.
- **Secrets** live only in `backend/.env` (git-ignored) locally and in Render's environment variables
  in production. Nothing secret belongs in the frontend or in a commit.
- **TiDB clock quirk:** on TiDB Serverless, the database's `NOW()` runs a few hours behind real UTC.
  Timestamps the app writes round-trip correctly, but don't compare Node's current time with
  database `NOW()`. Keep time comparisons entirely on one side (see
  [`backend/README.md`](backend/README.md#known-quirks)).

## Utility scripts

[`refactor_css.py`](refactor_css.py) and [`update_all_packages_css.py`](update_all_packages_css.py)
are one-off scripts from earlier redesigns. They bulk-edited CSS and markup across package pages.
**They are stale:** both expect package pages directly in `destinations/All_packages/`, but the pages
now live in per-state folders. Read them and fix their paths before running either one.

## Legacy Apps Script

`google-apps-script/Code.gs` is the old Google Apps Script + Google Sheets backend. It is no longer
used and is kept only as a reference and cold backup. `gas-deploy/` (git-ignored) was the local
`clasp` deploy folder for it. Production data was not imported from the Sheet, because the MySQL
database started fresh. The importer (`backend/migrate/import-from-sheets.js`) is still available if
that is ever needed.

## Licence

Copyright (c) 2026 Vihara Setu. All rights reserved. This is proprietary work; see [LICENSE](LICENSE). Contributions are by invitation only; see [CONTRIBUTING.md](CONTRIBUTING.md). Third-party images and fonts keep their own licences.
