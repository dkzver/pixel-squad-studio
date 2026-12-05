# Pixel Squad Studio

Comic-first production workspace for the Pixel Squad character series.

## Stack
- React + Vite frontend
- Node.js + Express API
- PostgreSQL JSONB persistence on Render
- Local JSON persistence fallback for development without DATABASE_URL

## Run locally
```bash
npm install
npm run dev
```
Open the Vite URL printed by the dev server. The API runs on port 3000.

## Production
```bash
npm install
npm run build
npm start
```
The server serves the compiled React app and exposes:
- `GET /api/health`
- `GET /api/project`
- `PUT /api/project`

## Render
A `render.yaml` Blueprint provisions a Node web service and PostgreSQL in Frankfurt. The app uses the internal DATABASE_URL supplied by Render. Review the Blueprint plan in Render before applying it. Existing static site remains untouched until the new service is live and verified.

## Current MVP
- Seeded six-character cast and pilot story “One umbrella for all”
- Editable characters, story synopsis/status, comic frames, Reels shot list and asset links
- Debounced server autosave
- Project JSON import/export
- PostgreSQL persistence when DATABASE_URL is configured
- Health endpoint for deployment checks

## Limitations
This is a single shared project without user accounts, roles, per-project isolation, binary media storage, AI image generation, video rendering or social publishing. Do not put large image data URLs into project JSON; media upload/storage is a later stage.

## License
No license has been added yet.