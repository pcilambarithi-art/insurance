# GALAXY INSURANCE

Full-stack insurance services, LIC premium estimation, and PAN India network hospital finder web application built with **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, and **PostgreSQL**.

## Core Features

1. **Public Portal**:
   - **Home** (`/`), **About Galaxy** (`/about`), **Insurance Services** (`/services` — LIC, Oriental Insurance & admin-extensible providers), and **Contact Us** (`/contact`).
2. **PAN India Network Hospital Finder** (`/hospitals`):
   - Preserves all **10,891** hospital records from `PAN India Network Hospitals_12.09.26.xlsx` across **28** normalized states, **606** districts, and **1,799** cities/places.
   - Database-driven 3-step cascading searchable dropdowns (`State` -> `District` -> `Place / City`) plus direct search across Hospital Name, Provider Code, City, District, State, and Pincode.
3. **Integrated LIC Premium Calculator** (`/lic-calculator`):
   - Verified brochure tabular rate tables & plan rules for Plans `714`, `715`, `720`, `733`, `736`, `745`, and `760`.
   - Computes Yearly, Half-Yearly, Quarterly, and Monthly premiums, HSA rebates, modal rebates, riders, GST, survival payouts, indicative bonuses / guaranteed additions, print view, downloadable **PDF quotation**, and enquiry submission.
4. **Customer Account & ADD NEW HOSPITAL** (`/register`, `/login`, `/profile`):
   - Edit contact details, track insurance enquiry status history, and submit new hospitals into `hospital_submissions` for admin review before public directory publication.
5. **Role-Based Admin Dashboard** (`/admin`):
   - Overview KPIs, pending hospital submission verification & duplicate checking, full hospital CRUD + Excel `.xlsx`/`.csv` import & export, insurance provider & service CRUD, LIC plan/rate management, customer directory, audit logs, and JSON backup download.

## Database & Development Commands

```powershell
# Install dependencies
npm install

# Start bundled PostgreSQL socket server, migrate schema, import Excel workbook & seed initial data
npm run db:setup

# Run full development stack (Postgres server + Next.js dev server)
npm run dev:all

# Or run production build & full production stack
npm run build
npm run start:all

# Run automated end-to-end verification tests (while server is running)
node scripts/verify-e2e.mjs
```

## Automatic Startup & Zero-`npm` Desktop/Mobile Launch

- **Windows Logon Auto-Start**: Registered Scheduled Task `GalaxyInsuranceAutoStart` runs `scripts/Start-Background.vbs` silently at login so PostgreSQL (`127.0.0.1:5433`) and Next.js (`0.0.0.0:3000`) run continuously in the background without any manual terminal commands.
- **Double-Click Launcher**: Double-click `Launch-Galaxy-Insurance.vbs` to ensure the background server is live and open `http://localhost:3000` automatically.
- **Stop Background Server**: Double-click `Stop-Galaxy-Insurance.vbs` if you ever want to stop the background processes manually.
- **Mobile Access on Same Wi-Fi**: Because the service binds `0.0.0.0:3000`, mobile phones on the same Wi-Fi network can open `http://<PC-LAN-IP>:3000` directly in Chrome/Safari with full login/session support.

## Initial Account & Seeding Configuration

- Customers can register directly on `/register`.
- When running `npm run db:seed` against a fresh database in production, provide `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` via environment variables (do not store credentials in source control).
