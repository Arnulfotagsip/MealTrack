# MealTrack

A personal meal and nutrition tracker. `frontend/` is a Next.js app, `backend/` is an Express API, and everything is stored in PostgreSQL. See [ARCHITECTURE.md](ARCHITECTURE.md) for how it fits together.

## Run it

Needs Node 24.7 or newer. Run these from this folder.

First time only:

```
npm --prefix backend install
npm --prefix frontend install
npm --prefix backend run db:generate
npm --prefix backend run db:deploy
```

Copy `backend/.env.example` to `backend/.env` and fill it in.

**Everyday use** (fast and light on memory):

```
npm run build
npm start
```

Build again only after the code changes.

**While changing code:** `npm run dev`

Then open http://localhost:3000. Ctrl+C stops both apps.

## Tests

`npm --prefix backend test` runs against the database in `backend/.env`. It creates throwaway accounts and deletes them afterwards.

## Installing the app

MealTrack can be installed from **Settings > Install app**, or from the browser menu. It works on `localhost`; on any other address, including a phone, the site must use HTTPS.

The app needs a connection. `frontend/public/sw.js` only shows an offline page, and never stores meals or account data on the device.
