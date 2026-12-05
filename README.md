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

## AI text and story generation

The authenticated AI API supports text providers:
- Google Gemini: `GEMINI_API_KEY`, optional `GEMINI_TEXT_MODEL` (default `gemini-2.5-flash`)
- Groq: `GROQ_API_KEY`, optional `GROQ_TEXT_MODEL` (default `llama-3.3-70b-versatile`)
- OpenRouter: `OPENROUTER_API_KEY`, optional `OPENROUTER_TEXT_MODEL` (default `meta-llama/llama-3.3-70b-instruct:free`)
- Cloudflare Workers AI: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, optional `CLOUDFLARE_TEXT_MODEL` (default `@cf/meta/llama-3.1-8b-instruct`)

Endpoints:
- `GET /api/ai/providers` reports whether provider credentials are configured (never returns secrets).
- `POST /api/ai/text` accepts tasks `story`, `scene_breakdown`, `frame_prompt`, `dialogue`; provider may be explicit or `auto`. Auto tries Gemini, Groq, OpenRouter, then Cloudflare, skipping providers without configured credentials and falling back after provider errors.

The Stories screen can draft a synopsis from an idea and convert it into comic frames. Each frame can have its visual prompt refined. The AI Centers screen displays configured text/image providers and lists the Render environment variable names. API keys must be added in Render Environment; they are never entered in the browser UI or committed to Git.

Free access and quotas are provider/account/region/model dependent and may change. The app does not promise unlimited free generations. Text generation is server-side and requires the selected provider's key.

## Full screenplay workflow

The Stories screen can generate a complete structured screenplay (not only a synopsis): logline, synopsis, genre, target audience, duration, 6–8 scenes, action, character dialogue, visual gag, punchline and transition. The screenplay is stored in the story record as editable text with its metadata. The storyboard generator then converts the screenplay into 8–14 sequential visual panels with scene and shot-type metadata. This workflow uses the configured text provider through `POST /api/ai/text`; a provider API key is required. Review generated creative content before production.

## AI image generation

Storyboard frames support multiple image providers:

- **Perchance** opens its generator in a separate tab. The scene prompt is copied to the clipboard; paste it into Perchance, generate and download the image, then upload it into the same frame. Perchance blocks third-party iframe embedding via `X-Frame-Options: sameorigin`, so it is intentionally not embedded.
- **Pollinations** uses the server-side `gen.pollinations.ai/image/{prompt}` API with a secret key. Set `POLLINATIONS_API_KEY` in Render and optionally `POLLINATIONS_IMAGE_MODEL` (default `black-forest-labs/flux.1-schnell`). Create a secret key at [Pollinations](https://enter.pollinations.ai/). Availability, model access, budget and any free credits depend on the user's account; this is not guaranteed unlimited free generation.
- **Cloudflare Workers AI** uses FLUX.1 schnell; set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in Render. Free allocation and model availability are subject to Cloudflare's current plan and limits.
- **OpenAI** uses `OPENAI_API_KEY` and optionally `OPENAI_IMAGE_MODEL`; this is a paid API.

Server-generated images are stored in PostgreSQL and served through authenticated `/api/media/:id` URLs. Server API generation is limited to 4 attempts per IP per 10 minutes. Uploads support PNG, JPEG and WebP (up to 9 MB).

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