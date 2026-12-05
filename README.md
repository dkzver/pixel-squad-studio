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

Storyboard image generation supports three providers. **Perchance** runs through its hosted image API iframe in the user's browser and does not require an API key; its availability, speed and free quota are controlled by Perchance. **Cloudflare Workers AI** uses FLUX.1 schnell; set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in Render (create a token with Workers AI Run permission). Cloudflare currently provides a daily free allocation, subject to account limits and change. Optionally set `CLOUDFLARE_IMAGE_MODEL`. **OpenAI** uses `OPENAI_API_KEY` and optionally `OPENAI_IMAGE_MODEL`; this provider is paid. Server-generated images are stored in PostgreSQL and served through authenticated `/api/media/:id` URLs. Server API generation is limited to 4 attempts per IP per 10 minutes.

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