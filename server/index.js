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
  stories: [{
    id: 'one-umbrella',
    title: 'Один зонтик на всех',
    logline: 'Шесть разноцветных пикселей пытаются укрыться от дождя под одним зонтом, но каждая новая идея превращает спасение от непогоды в ещё большую комедию.',
    summary: 'Во время внезапного ливня шесть пикселей обнаруживают, что их единственный зонтик слишком мал для всех. Попытки расширить его приводят к полёту, неожиданной лодочной прогулке и финальному цветному фейерверку из самих героев.',
    genre: 'Визуальная комедия без слов',
    targetAudience: 'Японская семейная аудитория',
    durationSeconds: 80,
    status: 'В разработке',
    script: `НАЗВАНИЕ: Один зонтик на всех
ЛОГЛАЙН: Шесть разноцветных пикселей пытаются укрыться от дождя под одним зонтом, но каждая новая идея превращает спасение от непогоды в ещё большую комедию.
СИНОПСИС: Pixel, Pinky, Zip, Wiz, Bolt и Gizmo попадают под внезапный дождь. Единственный крошечный зонтик становится причиной череды всё более нелепых решений: герои складываются в башню, изобретают огромный купол, взлетают как воздушный змей и заканчивают приключение в зонтике-лодке. История полностью понятна без слов: характеры раскрываются только через движения, мимику и визуальные последствия.

СЦЕНА 1 — ДОЖДЬ НАЧИНАЕТСЯ
ДЕЙСТВИЕ: Шесть разноцветных пикселей идут по дорожке. Первые капли падают на землю. Все одновременно поднимают глаза. Ещё одна капля попадает каждому точно на макушку. Pixel замечает сложенный крошечный зонтик и торжественно раскрывает его.
ДИАЛОГИ: Нет. История полностью без слов.
ВИЗУАЛЬНЫЙ ГЭГ: Все шестеро синхронно вытягиваются вверх, пытаясь поймать взглядом одну и ту же каплю, и сталкиваются лбами.
ФИНАЛЬНАЯ ШУТКА: Зонтик раскрывается и оказывается размером почти с голову Pixel.
ПЕРЕХОД: Остальные смотрят на зонтик, затем друг на друга.

СЦЕНА 2 — МЕСТА НЕ ХВАТАЕТ
ДЕЙСТВИЕ: Pixel приглашает Pinky под зонтик. Zip, Wiz, Bolt и Gizmo тоже протискиваются внутрь. Зонтик наклоняется то в одну, то в другую сторону, пытаясь накрыть всех. Каждый раз один герой оказывается снаружи.
ДИАЛОГИ: Нет.
ВИЗУАЛЬНЫЙ ГЭГ: Герои меняются местами по кругу, как цветные шарики в тесной коробке. Когда зонтик наконец накрывает всех, из-под него торчат шесть мокрых ножек.
ФИНАЛЬНАЯ ШУТКА: Зонтик выворачивается от того, что все одновременно пытаются спрятаться под ним.
ПЕРЕХОД: Wiz замечает, что герои могут расположиться друг над другом.

СЦЕНА 3 — ПИКСЕЛЬНАЯ БАШНЯ
ДЕЙСТВИЕ: Wiz жестами показывает план. Герои выстраиваются друг на друга: Bolt внизу, затем Gizmo, Zip, Pinky и Wiz; Pixel забирается наверх с зонтиком. Башня медленно покачивается, но держится.
ДИАЛОГИ: Нет.
ВИЗУАЛЬНЫЙ ГЭГ: Каждый пытается выглядеть невозмутимо, хотя нижние герои дрожат от веса, а верхние болтаются как маятник.
ФИНАЛЬНАЯ ШУТКА: Pixel раскрывает зонтик — и тот закрывает только его самого, оставляя всю башню под дождём.
ПЕРЕХОД: Gizmo замечает зонтик и решает его усовершенствовать.

СЦЕНА 4 — ИЗОБРЕТЕНИЕ GIZMO
ДЕЙСТВИЕ: Gizmo достаёт компактный механизм и прикрепляет к зонтику складные секции. Bolt удерживает ручку, Zip дёргает рычаг, Wiz проверяет конструкцию. Зонт раскрывается в огромный яркий купол, под которым наконец помещаются все шестеро.
ДИАЛОГИ: Нет.
ВИЗУАЛЬНЫЙ ГЭГ: Купол раскрывается так широко, что на мгновение накрывает не только героев, но и половину дорожки. Все гордо принимают позу победителей.
ФИНАЛЬНАЯ ШУТКА: Маленькая пружинка продолжает раскручиваться и начинает вращать огромный зонт над их головами.
ПЕРЕХОД: Ветер подхватывает край купола.

СЦЕНА 5 — НЕОЖИДАННЫЙ ПОЛЁТ
ДЕЙСТВИЕ: Порыв ветра выворачивает огромный зонт наизнанку. Он превращается в парашют и поднимает всех пикселей над землёй. Герои цепляются друг за друга и за ручку. Zip болтается на самом краю, а Wiz пытается сохранить серьёзный вид.
ДИАЛОГИ: Нет.
ВИЗУАЛЬНЫЙ ГЭГ: Пиксели вытягиваются в длинную разноцветную цепочку, повторяя форму ручки зонта. Bolt изо всех сил держится, но его щеки и тело трепещут на ветру.
ФИНАЛЬНАЯ ШУТКА: Gizmo случайно нажимает рычаг — зонт поворачивается и плавно опускает всю компанию прямо в огромную лужу.
ПЕРЕХОД: Вместо удара герои мягко плюхаются на поверхность воды.

СЦЕНА 6 — ЗОНТИК-ЛОДКА
ДЕЙСТВИЕ: Вывернутый купол плавает на воде как лодка. Шесть пикселей рассаживаются внутри. Сначала они насторожены, затем понимают, что больше не промокают, и расслабляются. Зонт медленно плывёт по луже.
ДИАЛОГИ: Нет.
ВИЗУАЛЬНЫЙ ГЭГ: Каждый гребёт маленькими ручками в свою сторону. Лодка вращается на месте, а герои делают вид, что так и задумано.
ФИНАЛЬНАЯ ШУТКА: Когда все синхронно гребут назад, лодка неожиданно разгоняется вперёд.
ПЕРЕХОД: Дождь прекращается, но на куполе остаётся много воды.

СЦЕНА 7 — ПОСЛЕДНЯЯ КАПЛЯ
ДЕЙСТВИЕ: Солнце выглядывает из-за облаков. Герои празднуют победу. Вода, скопившаяся в центре зонта, начинает медленно стекать к одному краю. Никто этого не замечает. Купол постепенно наклоняется.
ДИАЛОГИ: Нет.
ВИЗУАЛЬНЫЙ ГЭГ: Wiz замечает опасность первым и пытается предупредить остальных жестами, но все принимают это за праздничный танец.
ФИНАЛЬНАЯ ШУТКА: Огромная капля падает в центр зонта и подбрасывает всех шестерых высоко в воздух.
ПЕРЕХОД: Камера следует за разноцветными героями на фоне светлого неба.

СЦЕНА 8 — ЦВЕТНАЯ РАДУГА
ДЕЙСТВИЕ: Пиксели летят по дуге и приземляются один на другого, выстраиваясь в аккуратную разноцветную башню. Зонтик мягко раскрывается над ними и наконец идеально накрывает всю компанию. На небе появляется настоящая радуга.
ДИАЛОГИ: Нет.
ВИЗУАЛЬНЫЙ ГЭГ: Герои осторожно проверяют, все ли сухие. Pixel довольно кивает. В этот момент последняя маленькая капля падает с края зонтика прямо ему на макушку.
ФИНАЛЬНАЯ ШУТКА: Все шестеро одновременно смотрят на Pixel. Он медленно поднимает глаза, а зонтик сам собой закрывается и накрывает только его.
ПЕРЕХОД: Стоп-кадр на общей реакции команды; мягкое завершение.`
  }],
  frames: [
    'Шесть разноцветных пикселей Pixel, Pinky, Zip, Wiz, Bolt и Gizmo идут вместе. Начинается дождь; все одновременно замечают первые капли, а Pixel раскрывает крошечный зонтик.',
    'Все шестеро пытаются уместиться под маленьким зонтиком. Герои тесно меняются местами, зонтик наклоняется во все стороны, но кто-нибудь обязательно остаётся под дождём.',
    'Wiz предлагает выстроиться друг на друга. Получается высокая неустойчивая башня из шести разноцветных пикселей; зонтик наверху закрывает только Pixel.',
    'Gizmo прикрепляет к зонтику складной механизм. Zip дёргает рычаг, Bolt держит ручку, и зонтик раскрывается в огромный купол, накрывающий всех.',
    'Сильный порыв ветра выворачивает купол наизнанку. Он превращается в парашют и поднимает всех шестерых в воздух; герои цепляются друг за друга в длинную разноцветную цепочку.',
    'Парашют плавно опускает пикселей в большую лужу. Вывернутый зонт превращается в лодку; герои рассаживаются внутри и смешно гребут в разные стороны.',
    'Дождь заканчивается. Герои празднуют победу в зонтике-лодке, но скопившаяся в куполе вода перетекает к центру. Огромная капля падает внутрь и подбрасывает всех в воздух.',
    'Шесть пикселей летят по дуге и приземляются друг на друга в разноцветную башню. Зонтик раскрывается над всеми, на небе появляется радуга; последняя капля падает Pixel прямо на макушку.'
  ].map((description, i) => ({ id: `frame-${i + 1}`, description, duration: [4, 8, 8, 10, 12, 10, 10, 8][i], scene: i + 1, shotType: ['Общий','Средний','Общий','Общий','Динамичный общий','Общий','Крупный','Финальный общий'][i], imageUrl: '' })),
  shots: [
    { id: 'shot-1', title: 'Дождь начинается', frameId: 'frame-1', duration: 4, camera: 'Wide establishing', sound: 'Rain drops' },
    { id: 'shot-2', title: 'Всем тесно', frameId: 'frame-2', duration: 8, camera: 'Medium / quick cuts', sound: 'Comedic pops' },
    { id: 'shot-3', title: 'Пиксельная башня', frameId: 'frame-3', duration: 8, camera: 'Tilt up', sound: 'Wobble' },
    { id: 'shot-4', title: 'Огромный купол', frameId: 'frame-4', duration: 10, camera: 'Wide reveal', sound: 'Mechanical unfolding' },
    { id: 'shot-5', title: 'Полёт на зонте', frameId: 'frame-5', duration: 12, camera: 'Dynamic follow', sound: 'Wind whoosh' },
    { id: 'shot-6', title: 'Зонт-лодка', frameId: 'frame-6', duration: 10, camera: 'Low tracking', sound: 'Water splash' },
    { id: 'shot-7', title: 'Последняя капля', frameId: 'frame-7', duration: 10, camera: 'Slow push in', sound: 'Big drop / boing' },
    { id: 'shot-8', title: 'Цветная радуга', frameId: 'frame-8', duration: 8, camera: 'Wide final tableau', sound: 'Soft sparkle' }
  ],
  assets: []
};


async function migrateLegacyUmbrellaStory() {
  const project = await readProject();
  if (!project || !Array.isArray(project.stories) || !Array.isArray(project.frames)) return;
  const umbrella = project.stories.find(item => item.id === 'one-umbrella' || /umbrella|зонт/i.test(item.title || ''));
  if (!umbrella) return;
  const legacyText = [umbrella.summary, umbrella.script, ...project.frames.map(frame => frame.description)].join(' ');
  if (!/ут[её]нок|duckling/i.test(legacyText)) return;

  const replacement = seed.stories[0];
  const oldFrameIds = new Set(Array.from({ length: 8 }, (_, index) => 'frame-' + (index + 1)));
  project.stories = project.stories.map(item => item.id === umbrella.id ? replacement : item);
  project.frames = [
    ...seed.frames,
    ...project.frames.filter(frame => !oldFrameIds.has(frame.id))
  ];
  const oldShotIds = new Set(Array.from({ length: 6 }, (_, index) => 'shot-' + (index + 1)));
  project.shots = [
    ...seed.shots,
    ...(project.shots || []).filter(shot => !oldShotIds.has(shot.id))
  ];
  await writeProject(project);
  console.log('Migrated legacy umbrella episode to the silent six-pixel comedy story');
}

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
await migrateLegacyUmbrellaStory();
const server = app.listen(port, '0.0.0.0', () => console.log(`Pixel Squad Studio listening on ${port}`));
async function shutdown() {
  server.close(async () => { await closeStore(); process.exit(0); });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);