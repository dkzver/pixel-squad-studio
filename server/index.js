import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeStore, readProject, writeProject, saveMedia, readMedia, closeStore } from './db.js';

const app = express();
const port = Number(process.env.PORT || 3000);
const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(root, '../dist');

const seed = {
  characters: [
    { id: 'pixel', name: 'Pixel', color: '#4FC3F7', role: 'Любознательный помощник', trait: 'Хочет помочь, но усложняет простые вещи.' },
    { id: 'pinky', name: 'Pinky', color: '#F48FB1', role: 'Оптимист', trait: 'Всегда видит хорошую сторону.' },
    { id: 'zip', name: 'Zip', color: '#FFD54F', role: 'Торопыга', trait: 'Действует раньше, чем думает.' },
    { id: 'wiz', name: 'Wiz', color: '#B39DDB', role: 'Уверенный умник', trait: 'Уверен, что знает решение.' },
    { id: 'bolt', name: 'Bolt', color: '#EF5350', role: 'Силач', trait: 'Решает проблемы силой.' },
    { id: 'gizmo', name: 'Gizmo', color: '#81C784', role: 'Изобретатель', trait: 'Создаёт устройства для любой задачи.' }
  ],
  stories: [{ id: 'one-umbrella', title: 'One umbrella for all', status: 'В разработке', summary: 'Одна маленькая зонт-затея превращается в цепочку нелепых событий. В финале Pixel спасает утёнка, а радуга завершает дождливый день.' }],
  frames: [
    'Начинается дождь. Pixel замечает Pinky без зонта.',
    'Pixel гордо предлагает крошечный зонтик. Он едва закрывает одного персонажа.',
    'Zip появляется с огромным пляжным зонтом.',
    'Порыв ветра подхватывает зонт и всю команду. Герои хватаются друг за друга.',
    'Цепочка теряет равновесие — все падают в большую лужу.',
    'Pixel прикрывает маленького утёнка от брызг.',
    'Утёнок радостно плещется и обливает Pixel. Появляется радуга.',
    'Утёнок усаживается Pixel на голову. Все улыбаются глазами.'
  ].map((description, i) => ({ id: `frame-${i + 1}`, description, duration: 3, imageUrl: '' })),
  shots: [
    { id: 'shot-1', title: 'Rain begins', duration: 3, camera: 'Wide establishing', sound: 'Soft rain' },
    { id: 'shot-2', title: 'Tiny umbrella', duration: 4, camera: 'Medium / push in', sound: 'Comedic pop' },
    { id: 'shot-3', title: 'Beach umbrella', duration: 4, camera: 'Low angle reveal', sound: 'Whoosh' },
    { id: 'shot-4', title: 'Wind lift', duration: 5, camera: 'Tilt up / follow', sound: 'Wind gust' },
    { id: 'shot-5', title: 'Puddle landing', duration: 4, camera: 'Fast tilt down', sound: 'Big splash' },
    { id: 'shot-6', title: 'Duckling and rainbow', duration: 5, camera: 'Slow pull back', sound: 'Warm sparkle' }
  ],
  assets: []
};

app.disable('x-powered-by');
app.use(express.json({ limit: '16mb' }));

const cookieName = 'pixel_squad_session';
const sessionTtl = 7 * 24 * 60 * 60;
const loginAttempts = new Map();
const imageAttempts = new Map();
const secureEqual = (a, b) => {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
};
function sign(value) {
  return crypto.createHmac('sha256', process.env.SESSION_SECRET || '').update(value).digest('base64url');
}
function makeSession() {
  const payload = String(Math.floor(Date.now() / 1000) + sessionTtl);
  return payload + '.' + sign(payload);
}
function validSession(req) {
  const raw = (req.headers.cookie || '').split(';').map(v => v.trim()).find(v => v.startsWith(cookieName + '='));
  if (!raw) return false;
  const token = decodeURIComponent(raw.slice(cookieName.length + 1));
  const [expires, signature] = token.split('.');
  if (!expires || !signature || Number(expires) < Math.floor(Date.now() / 1000)) return false;
  return secureEqual(signature, sign(expires));
}
function requireAuth(req, res, next) {
  if (validSession(req)) return next();
  res.status(401).json({ error: 'Authentication required' });
}
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/api/session', (req, res) => res.json({ authenticated: validSession(req) }));
app.post('/api/login', (req, res) => {
  if (!process.env.APP_PASSWORD || !process.env.SESSION_SECRET) {
    return res.status(503).json({ error: 'Вход ещё не настроен на сервере.' });
  }
  const ip = req.ip;
  const now = Date.now();
  const recent = (loginAttempts.get(ip) || []).filter(t => now - t < 10 * 60 * 1000);
  if (recent.length >= 10) return res.status(429).json({ error: 'Слишком много попыток. Попробуйте позже.' });
  if (!secureEqual(req.body?.password || '', process.env.APP_PASSWORD)) {
    recent.push(now);
    loginAttempts.set(ip, recent);
    return res.status(401).json({ error: 'Неверный пароль.' });
  }
  loginAttempts.delete(ip);
  res.setHeader('Set-Cookie', cookieName + '=' + encodeURIComponent(makeSession()) + '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=' + sessionTtl);
  res.json({ authenticated: true });
});
app.post('/api/logout', (_req, res) => {
  res.setHeader('Set-Cookie', cookieName + '=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0');
  res.json({ authenticated: false });
});

const textProviderConfig = {
  gemini: { label: 'Google Gemini', env: 'GEMINI_API_KEY' },
  groq: { label: 'Groq', env: 'GROQ_API_KEY' },
  openrouter: { label: 'OpenRouter', env: 'OPENROUTER_API_KEY' },
  cloudflare: { label: 'Cloudflare Workers AI', env: 'CLOUDFLARE_API_TOKEN' }
};
app.get('/api/ai/providers', requireAuth, (_req, res) => {
  res.json({
    text: Object.entries(textProviderConfig).map(([id, item]) => ({ id, label: item.label, configured: !!process.env[item.env] && (id !== 'cloudflare' || !!process.env.CLOUDFLARE_ACCOUNT_ID) })),
    images: [
      { id: 'cloudflare', label: 'Cloudflare FLUX', configured: !!process.env.CLOUDFLARE_ACCOUNT_ID && !!process.env.CLOUDFLARE_API_TOKEN },
      { id: 'pollinations', label: 'Pollinations', configured: !!process.env.POLLINATIONS_API_KEY },
      { id: 'openai', label: 'OpenAI', configured: !!process.env.OPENAI_API_KEY }
    ]
  });
});
async function callTextProvider(provider, prompt, modelOverride = '') {
  const envModel = process.env[(provider === 'gemini' ? 'GEMINI' : provider === 'groq' ? 'GROQ' : provider === 'openrouter' ? 'OPENROUTER' : 'CLOUDFLARE') + '_TEXT_MODEL'];
  const model = String(modelOverride || envModel || '').trim().slice(0, 180);
  if (provider === 'gemini') {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new Error('Не задан GEMINI_API_KEY');
    const selected = model || 'gemini-2.5-flash';
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(selected) + ':generateContent?key=' + encodeURIComponent(key), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.85 } }),
      signal: AbortSignal.timeout(90000)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error?.message || 'Gemini API error ' + response.status);
    return result.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim() || '';
  }
  if (provider === 'groq' || provider === 'openrouter') {
    const key = process.env[provider === 'groq' ? 'GROQ_API_KEY' : 'OPENROUTER_API_KEY'];
    if (!key) throw new Error('Не задан API-ключ ' + provider);
    const base = provider === 'groq' ? 'https://api.groq.com/openai/v1/chat/completions' : 'https://openrouter.ai/api/v1/chat/completions';
    const selected = provider === 'groq'
      ? ((!model || model === 'llama-3.3-70b-versatile') ? 'openai/gpt-oss-120b' : model)
      : (model || 'meta-llama/llama-3.3-70b-instruct:free');
    const response = await fetch(base, {
      method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', ...(provider === 'openrouter' ? { 'HTTP-Referer': 'https://pixel-squad-studio-app-6570.onrender.com', 'X-Title': 'Pixel Squad Studio' } : {}) },
      body: JSON.stringify({ model: selected, messages: [{ role: 'user', content: prompt }], temperature: 0.85 }),
      signal: AbortSignal.timeout(90000)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error?.message || provider + ' API error ' + response.status);
    return result.choices?.[0]?.message?.content?.trim() || '';
  }
  if (provider === 'cloudflare') {
    if (!process.env.CLOUDFLARE_API_TOKEN || !process.env.CLOUDFLARE_ACCOUNT_ID) throw new Error('Cloudflare Workers AI не настроен');
    const selected = model || '@cf/meta/llama-3.1-8b-instruct';
    const response = await fetch('https://api.cloudflare.com/client/v4/accounts/' + encodeURIComponent(process.env.CLOUDFLARE_ACCOUNT_ID) + '/ai/run/' + selected.split('/').filter(Boolean).join('/'), {
      method: 'POST', headers: { Authorization: 'Bearer ' + process.env.CLOUDFLARE_API_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'system', content: 'You are a professional comic book writer. Return useful, structured creative text.' }, { role: 'user', content: prompt }] }),
      signal: AbortSignal.timeout(90000)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.success === false) throw new Error(result.errors?.[0]?.message || 'Cloudflare API error ' + response.status);
    return result.result?.response || result.result?.output || '';
  }
  throw new Error('Неизвестный текстовый провайдер');
}
app.post('/api/ai/text', requireAuth, async (req, res) => {
  const task = String(req.body?.task || 'story');
  const provider = String(req.body?.provider || 'auto');
  const prompt = String(req.body?.prompt || '').slice(0, 12000);
  const requestedModels = req.body?.models && typeof req.body.models === 'object' ? req.body.models : {};
  if (!['story', 'frame_prompt', 'dialogue', 'scene_breakdown'].includes(task)) return res.status(400).json({ error: 'Неизвестная задача генерации.' });
  if (!prompt.trim()) return res.status(400).json({ error: 'Добавьте описание задачи.' });
  const order = provider === 'auto' ? ['gemini', 'groq', 'openrouter', 'cloudflare'] : [provider];
  if (order.some(id => !textProviderConfig[id])) return res.status(400).json({ error: 'Неизвестный текстовый провайдер.' });
  const errors = [];
  for (const id of order) {
    if (!process.env[textProviderConfig[id].env] || (id === 'cloudflare' && !process.env.CLOUDFLARE_ACCOUNT_ID)) { errors.push(textProviderConfig[id].label + ': ключ не настроен'); continue; }
    try {
      const text = await callTextProvider(id, prompt, requestedModels[id]);
      if (!text) throw new Error('Модель вернула пустой ответ');
      return res.json({ text, provider: id, fallback: errors.length > 0 });
    } catch (error) { errors.push(textProviderConfig[id].label + ': ' + error.message); }
  }
  res.status(502).json({ error: 'Не удалось получить ответ от текстовых моделей. ' + errors.join(' | ') });
});

app.post('/api/images/generate', requireAuth, async (req, res) => {
  const provider = String(req.body?.provider || 'openai');
  if (!['openai', 'cloudflare', 'pollinations'].includes(provider)) return res.status(400).json({ error: 'Выберите серверного провайдера.' });
  const missing = provider === 'openai' ? !process.env.OPENAI_API_KEY : provider === 'cloudflare' ? (!process.env.CLOUDFLARE_ACCOUNT_ID || !process.env.CLOUDFLARE_API_TOKEN) : !process.env.POLLINATIONS_API_KEY;
  if (missing) return res.status(503).json({ error: provider === 'cloudflare'
    ? 'Cloudflare Workers AI не подключён: задайте CLOUDFLARE_ACCOUNT_ID и CLOUDFLARE_API_TOKEN в Render. На Free-плане доступна дневная квота.'
    : provider === 'pollinations'
      ? 'Pollinations не подключён: создайте API key на enter.pollinations.ai и задайте POLLINATIONS_API_KEY в Render. Проверьте бесплатный баланс/квоту аккаунта.'
      : 'OpenAI не подключён: задайте OPENAI_API_KEY в Render.' });
  const ip = req.ip;
  const now = Date.now();
  const recent = (imageAttempts.get(ip) || []).filter(t => now - t < 10 * 60 * 1000);
  if (recent.length >= 4) return res.status(429).json({ error: 'Лимит генераций: 4 изображения за 10 минут. Попробуйте позже.' });
  const frameId = String(req.body?.frameId || '');
  if (!frameId || frameId.length > 100) return res.status(400).json({ error: 'Укажите кадр для генерации.' });
  try {
    const project = await readProject();
    const frame = project?.frames?.find(item => item.id === frameId);
    if (!frame) return res.status(404).json({ error: 'Кадр не найден.' });
    const story = project.stories?.[0];
    const cast = (project.characters || []).map(c => `${c.name}: ${c.role}; ${c.trait}`).join('\n');
    const prompt = [
      'Create a polished, expressive, family-friendly comic illustration for a short animated comedy.',
      'Visual direction: premium stylized 3D animation, clean cinematic composition, soft studio-quality lighting, readable silhouettes, vibrant but tasteful colors.',
      'No speech bubbles, no captions, no lettering, no watermark. Single image, not a page or collage.',
      story?.title ? 'Episode: ' + story.title : '',
      cast ? 'Character continuity guide (use only characters relevant to this frame):\n' + cast : '',
      'Frame description: ' + String(frame.description || '').slice(0, 1800)
    ].filter(Boolean).join('\n\n');
    recent.push(now);
    imageAttempts.set(ip, recent);
    let response, encoded, mimeType = 'image/png';
    if (provider === 'cloudflare') {
      const account = encodeURIComponent(process.env.CLOUDFLARE_ACCOUNT_ID);
      const model = process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-1-schnell';
      response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${model}`, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + process.env.CLOUDFLARE_API_TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.slice(0, 2048), steps: 4 })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success === false) {
        console.error('Cloudflare image provider returned status', response.status, result.errors?.[0]?.code || 'provider_error');
        return res.status(response.status === 429 ? 429 : 502).json({ error: result.errors?.[0]?.message || 'Cloudflare не смог сгенерировать изображение. Проверьте лимит и токен.' });
      }
      encoded = result.result?.image;
      mimeType = 'image/jpeg';
    } else if (provider === 'pollinations') {
      const model = process.env.POLLINATIONS_IMAGE_MODEL || 'black-forest-labs/flux.1-schnell';
      const url = new URL('https://gen.pollinations.ai/image/' + encodeURIComponent(prompt));
      url.searchParams.set('model', model);
      url.searchParams.set('width', '1024');
      url.searchParams.set('height', '1024');
      url.searchParams.set('safe', 'true');
      response = await fetch(url, {
        headers: { Authorization: 'Bearer ' + process.env.POLLINATIONS_API_KEY, Accept: 'image/*' },
        signal: AbortSignal.timeout(180000)
      });
      if (!response.ok) {
        const providerMessage = await response.text().catch(() => '');
        console.error('Pollinations image provider returned status', response.status);
        return res.status(response.status === 429 ? 429 : 502).json({ error: response.status === 401 || response.status === 403
          ? 'Pollinations отклонил ключ или модель. Проверьте API key и доступ к модели.'
          : response.status === 429 ? 'Pollinations временно ограничил запросы или закончился доступный баланс.'
          : 'Pollinations не смог сгенерировать изображение. Попробуйте позже.' });
      }
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.startsWith('image/')) return res.status(502).json({ error: 'Pollinations вернул не изображение.' });
      const buffer = Buffer.from(await response.arrayBuffer());
      if (!buffer.length || buffer.length > 12 * 1024 * 1024) return res.status(502).json({ error: 'Размер изображения не поддерживается.' });
      const mediaId = crypto.randomUUID();
      await saveMedia(mediaId, contentType.split(';')[0], buffer);
      return res.json({ imageUrl: '/api/media/' + mediaId, provider });
    } else {
      response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-2.6-flare',
          prompt,
          size: '1024x1024',
          quality: 'medium',
          output_format: 'png'
        })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        console.error('OpenAI image provider returned status', response.status, result.error?.code || result.error?.type || 'provider_error');
        return res.status(response.status === 429 ? 429 : 502).json({ error: result.error?.message || 'OpenAI не смог сгенерировать изображение. Проверьте API и доступ к модели.' });
      }
      encoded = result.data?.[0]?.b64_json;
    }
    if (!encoded || typeof encoded !== 'string') return res.status(502).json({ error: 'Модель не вернула изображение.' });
    const buffer = Buffer.from(encoded, 'base64');
    if (!buffer.length || buffer.length > 12 * 1024 * 1024) return res.status(502).json({ error: 'Размер изображения не поддерживается.' });
    const mediaId = crypto.randomUUID();
    await saveMedia(mediaId, mimeType, buffer);
    res.json({ imageUrl: '/api/media/' + mediaId, provider });
  } catch (error) {
    console.error('Image generation failed:', error.message);
    res.status(500).json({ error: 'Ошибка генерации или сохранения изображения.' });
  }
});

app.post('/api/media/import', requireAuth, async (req, res) => {
  const value = String(req.body?.dataUrl || '');
  const match = value.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return res.status(400).json({ error: 'Поддерживаются PNG, JPEG и WebP.' });
  if (match[2].length > 12 * 1024 * 1024) return res.status(413).json({ error: 'Изображение слишком большое.' });
  try {
    const buffer = Buffer.from(match[2], 'base64');
    if (!buffer.length || buffer.length > 9 * 1024 * 1024) return res.status(413).json({ error: 'Изображение слишком большое.' });
    const id = crypto.randomUUID();
    await saveMedia(id, match[1], buffer);
    res.json({ imageUrl: '/api/media/' + id });
  } catch (error) {
    console.error('Media import failed:', error.message);
    res.status(500).json({ error: 'Не удалось сохранить изображение.' });
  }
});

app.get('/api/media/:id', requireAuth, async (req, res) => {
  if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) return res.status(404).end();
  try {
    const media = await readMedia(req.params.id);
    if (!media) return res.status(404).end();
    res.set('Content-Type', media.mimeType);
    res.set('Cache-Control', 'private, max-age=31536000, immutable');
    res.send(media.data);
  } catch (error) {
    console.error('Media read failed:', error.message);
    res.status(500).end();
  }
});

app.get('/api/project', requireAuth, async (_req, res, next) => {
  try {
    const project = await readProject();
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.set('Cache-Control', 'no-store');
    res.json(project);
  } catch (error) { next(error); }
});

app.put('/api/project', requireAuth, async (req, res, next) => {
  try {
    const project = req.body;
    if (!project || !Array.isArray(project.characters) || !Array.isArray(project.stories) ||
        !Array.isArray(project.frames) || !Array.isArray(project.shots) || !Array.isArray(project.assets)) {
      return res.status(400).json({ error: 'Invalid project structure' });
    }
    if (JSON.stringify(project).length > 1_500_000) {
      return res.status(413).json({ error: 'Project is too large. Store large media as files, not inline data.' });
    }
    await writeProject(project);
    res.json({ saved: true, updatedAt: new Date().toISOString() });
  } catch (error) { next(error); }
});

app.use(express.static(dist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(dist, 'index.html'));
});
app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
});

await initializeStore(seed);
const server = app.listen(port, '0.0.0.0', () => console.log(`Pixel Squad Studio listening on ${port}`));
async function shutdown() {
  server.close(async () => { await closeStore(); process.exit(0); });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);