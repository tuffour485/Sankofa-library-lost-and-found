# Campus Library Lost & Found System

A simple, modern, University Library-centered Lost & Found web application built for a 5-member university group project (Group 57).

## Quick Start (Windows / macOS / Linux)

1. Make sure **Node.js (v18+)** is installed (`node -v`). No external `npm install` packages are required.
2. Open a terminal inside this folder and run:
   ```bash
   node server.js
   ```
3. Open your browser to: **http://localhost:3000**

## Run Automated Tests

```bash
node tests/app.test.js
```

## Demo Credentials

- **Administrator (Library Staff):** `admin@library.edu` / `Admin@123` (via `/admin-login.html`)
- **Student:** `20250419` (or `prince.tuffour@student.edu`) / `Student@123` (via `/login.html`)

## Project Structure

- `server.js` — Main HTTP server serving APIs, uploads, and all 11 HTML pages.
- `database/schema.sql` — Relational SQL schema (`Users`, `Lost_Items`, `Found_Items`, `Recovery_Requests`).
- `database/db.js` — Data persistence layer with `scrypt` password hashing and seeded demo data.
- `middleware/auth.js` — HMAC-SHA256 signed HTTP-only cookie authentication and role guards (`STUDENT`, `ADMINISTRATOR`).
- `routes/` — Modular API handlers (`auth.routes.js`, `lost.routes.js`, `found.routes.js`, `recovery.routes.js`, `admin.routes.js`).
- `public/` — All 11 required responsive pages styled in Navy Blue (`#1E3A8A`) & Royal Blue (`#2563EB`).
- `tests/app.test.js` — Automated integration test suite.
- `docs/` — Academic documentation (SRS, UML diagrams, Design Doc, Test Plan, Risk Register, 8-Week Sprint Plan, GitHub Guide, 10-Min Demo Script, Reflections).
