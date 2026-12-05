import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeStore, readProject, writeProject, closeStore } from './db.js';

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
app.use(express.json({ limit: '2mb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.get('/api/project', async (_req, res, next) => {
  try {
    const project = await readProject();
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.set('Cache-Control', 'no-store');
    res.json(project);
  } catch (error) { next(error); }
});

app.put('/api/project', async (req, res, next) => {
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