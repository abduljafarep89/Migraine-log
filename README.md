# MigraineLog — Mobile PWA & Trigger Dashboard

A private, offline-first Progressive Web App (PWA) for logging migraines, spotting 24-hour trigger patterns, tracking medication days, and exporting summaries for doctor visits.

## Features
- **Migraine-Friendly Dark Mode** by default (with Light Mode toggle).
- **Dashboard & Analytics**: Monthly attack vs. medication-day trends, top triggers, most effective relief methods, and time-of-day patterns.
- **Medication-Day Watch**: Automatically counts unique acute medication days over the last 30 days.
- **100% Private & Offline**: All data is stored locally on your phone (`localStorage`), with a Service Worker so it works without internet.
- **Backup & Export**: Export directly to CSV (Excel), JSON backup/restore, and one-tap Doctor Visit Summary copy.

## How to Host on GitHub Pages (2 Minutes)
1. Create a new repository on GitHub (e.g., `migraine-tracker`).
2. Upload all files and the `icons/` folder from this package into the root of your repository.
3. Go to **Settings → Pages**.
4. Under **Build and deployment → Branch**, select `main` and `/ (root)`, then click **Save**.
5. Wait ~1 minute and open `https://<your-username>.github.io/<repo-name>/`.

## How to Install on Mobile
- **Android (Chrome)**: Open your GitHub Pages URL → tap the **⋮ menu** → **Add to Home screen** / **Install app**.
- **iPhone (Safari)**: Open the URL → tap the **Share** button → **Add to Home Screen**.
