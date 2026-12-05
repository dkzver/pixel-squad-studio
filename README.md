# Pixel Squad Studio

Comic-first production workspace for the Pixel Squad character series.

## Stack
- React + Vite frontend
- Node.js + Express API
- PostgreSQL JSONB persistence on Render
- OpenAI image generation for storyboard frames (server-side API key; generated images stored in PostgreSQL)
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

## AI image generation

To enable storyboard image generation, set `OPENAI_API_KEY` in the Render service environment variables. Optionally set `OPENAI_IMAGE_MODEL` (defaults to `gpt-image-2.6-flare`). The API key stays on the server and is never sent to the browser. Each frame can be generated from its description and the current cast/story context; generated PNGs are stored in the `project_media` PostgreSQL table and served through authenticated `/api/media/:id` URLs. The endpoint limits each IP to 4 generation attempts per 10 minutes. Image generation incurs provider charges and requires an API account with image-generation access.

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
This is a single shared project without user accounts, roles, per-project isolation, video rendering or social publishing. Do not put large image data URLs into project JSON; media upload/storage is a later stage.

## License
No license has been added yet.