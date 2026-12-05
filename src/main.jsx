import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const empty = { characters: [], stories: [], frames: [], shots: [], assets: [], aiModels: { gemini: 'gemini-2.5-flash', groq: 'openai/gpt-oss-120b', openrouter: 'meta-llama/llama-3.3-70b-instruct:free', cloudflare: '@cf/meta/llama-3.1-8b-instruct' } };
const nav = [['home','Обзор'],['characters','Персонажи'],['stories','Истории'],['storyboard','Раскадровка'],['reels','Reels Studio'],['assets','Материалы'],['ai','AI-центры']];
function App() {
  const [page,setPage]=useState('home');
  const [data,setData]=useState(empty);
  const [activeStoryId,setActiveStoryId]=useState('');
  const [loading,setLoading]=useState(true);
  const [saveState,setSaveState]=useState('Загрузка проекта…');
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [authenticated,setAuthenticated]=useState(false);
  const [password,setPassword]=useState('');
  const [loginError,setLoginError]=useState('');
  const [loggingIn,setLoggingIn]=useState(false);
  const [generatingFrames,setGeneratingFrames]=useState({});
  const [imageProvider,setImageProvider]=useState('perchance');
  const [textProvider,setTextProvider]=useState('auto');
  const [storyIdea,setStoryIdea]=useState('');
  const [aiBusy,setAiBusy]=useState('');
  const [aiProviders,setAiProviders]=useState(null);
  const saveQueue=useRef(Promise.resolve());
  function normalizeProject(raw){
    const project={...empty,...raw};const firstId=project.stories?.[0]?.id||'';
    project.stories=(project.stories||[]).map(item=>({...item,characterIds:Array.isArray(item.characterIds)?item.characterIds:(item.id===firstId?project.characters.map(c=>c.id):[])}));
    project.frames=(project.frames||[]).map(frame=>({...frame,storyId:frame.storyId||firstId}));
    project.shots=(project.shots||[]).map(shot=>({...shot,storyId:shot.storyId||firstId}));
    project.assets=(project.assets||[]).map(asset=>({...asset,storyId:asset.storyId||firstId}));return project;
  }
  const story=data.stories.find(item=>item.id===activeStoryId)||data.stories[0]||{id:'',title:'',summary:'',status:'Идея',characterIds:[]};
  const storyCharacters=data.characters.filter(character=>(story.characterIds||[]).includes(character.id));
  const storyFrames=data.frames.filter(frame=>(frame.storyId||data.stories[0]?.id)===story.id);
  const storyShots=data.shots.filter(shot=>(shot.storyId||data.stories[0]?.id)===story.id);
  const storyAssets=data.assets.filter(asset=>(asset.storyId||data.stories[0]?.id)===story.id);
  useEffect(()=>{
    fetch('/api/session').then(r=>r.json()).then(async s=>{
      if(!s.authenticated){setLoading(false);return}
      setAuthenticated(true);
      const r=await fetch('/api/project');
      if(!r.ok)throw Error('Не удалось загрузить проект');
      const project=normalizeProject(await r.json());setData(project);setActiveStoryId(project.stories[0]?.id||'');
    }).catch(e=>setError(e.message)).finally(()=>setLoading(false));
  },[]);
  useEffect(()=>{if(authenticated){fetch('/api/ai/providers').then(r=>r.ok?r.json():null).then(setAiProviders).catch(()=>{})}},[authenticated]);
  function parseAiJson(raw){
    let text=String(raw||'').trim();
    if(text.startsWith('```')){text=text.replace(/^```(?:json)?\s*/i,'');if(text.endsWith('```'))text=text.slice(0,-3);}
    text=text.trim();const first=text.search(/[\[{]/);if(first>=0)text=text.slice(first);
    let inString=false,escaped=false,depth=0,end=-1;
    for(let i=0;i<text.length;i++){const ch=text[i];if(inString){if(escaped)escaped=false;else if(ch==='\\')escaped=true;else if(ch==='"')inString=false;continue;}if(ch==='"'){inString=true;continue;}if(ch==='{'||ch==='[')depth++;else if(ch==='}'||ch===']'){depth--;if(depth===0){end=i+1;break;}}}
    if(end>0)text=text.slice(0,end);text=text.replace(/,\s*([}\]])/g,'$1');return JSON.parse(text);
  }
  async function parseOrRepairJson(raw,task){
    try{return parseAiJson(raw)}catch(firstError){
      const repairPrompt='Repair this invalid or truncated JSON. Return ONLY complete valid JSON, no markdown or explanation. Preserve available content; if cut off, finish the structure reasonably. Task: '+task+'\nJSON:\n'+String(raw||'').slice(0,10000);
      const apiTask=task.includes('кадр')||task.includes('раскадров')?'scene_breakdown':'story';
      const repaired=await requestText(apiTask,repairPrompt);
      try{return parseAiJson(repaired.text)}catch(secondError){throw Error('Модель вернула некорректный JSON даже после попытки исправления. Повтори генерацию. '+secondError.message)}
    }
  }
  async function requestText(task,prompt){const r=await fetch('/api/ai/text',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task,prompt,provider:textProvider,models:data.aiModels||{}})});const result=await r.json();if(!r.ok)throw Error(result.error||'Ошибка AI-генерации');return result;}
  async function generateStory(){
    setAiBusy('story');setError('');setNotice('');
    try{
      const cast=storyCharacters.map(c=>c.name+': '+c.role+'; характер: '+c.trait).join('\n');
      const prompt=[
        'Ты — профессиональный сценарист коротких визуальных комедий для японской семейной аудитории. Напиши законченный сценарий комикса на 60–120 секунд. Комедия должна работать без перевода: никаких реплик, надписей, подписей и текста внутри изображений. Весь юмор строится на действиях героев, мимике, пластике, столкновениях, визуальных контрастах и эскалации последствий.',
        'Идея: '+(storyIdea||story.summary||'Неожиданная бытовая проблема превращается в комическую цепочку событий.'),
        'Персонажи: '+cast,
        'Сохраняй характеры персонажей. Не добавляй новых главных героев. Сделай 6–8 сцен: визуальный хук, завязка, эскалация комедии, неожиданный поворот, эмоциональный момент и сильный визуальный финал. Юмор должен быть в действиях, мимике, контрасте характеров, визуальных гэгax и неожиданных последствиях.',
        'Пиши на русском. Верни обычный текст, НЕ JSON и НЕ Markdown code block. Используй точно такую структуру:',
        'НАЗВАНИЕ: короткое название',
        'ЛОГЛАЙН: одно предложение',
        'СИНОПСИС: 2–3 предложения',
        'СЦЕНА 1 — ЛОКАЦИЯ',
        'ДЕЙСТВИЕ: подробное визуальное действие и постановка сцены.',
        'ДИАЛОГИ: Нет. История рассказывается визуально, без слов.',
        'ВИЗУАЛЬНЫЙ ГЭГ: конкретная зрительная шутка',
        'ФИНАЛЬНАЯ ШУТКА: комический удар сцены',
        'ПЕРЕХОД: как сцена переходит в следующую',
        'Повтори структуру для 6–8 сцен. Каждая сцена должна иметь конкретное визуальное действие и минимум один физический гэг. Не добавляй комментариев до или после сценария.'
      ].join('\n\n');
      const result=await requestText('story',prompt);
      const script=String(result.text||'').trim();
      if(script.length<350)throw Error('Ответ модели слишком короткий. Попробуй ещё раз.');
      const titleMatch=script.match(/НАЗВАНИЕ\s*:\s*([^\n]+)/i);
      const loglineMatch=script.match(/ЛОГЛАЙН\s*:\s*([^\n]+)/i);
      const summaryMatch=script.match(/СИНОПСИС\s*:\s*([\s\S]*?)(?=\n\s*(?:СЦЕНА|SCENE)\s*\d|$)/i);
      const sceneCount=(script.match(/(?:^|\n)\s*(?:СЦЕНА|SCENE)\s*\d+/gi)||[]).length;
      const next={...story,id:story.id||'main',title:titleMatch?.[1]?.trim()||story.title||'Новая история',summary:summaryMatch?.[1]?.trim()||story.summary||loglineMatch?.[1]?.trim()||'',logline:loglineMatch?.[1]?.trim()||'',genre:'Комедия',targetAudience:'Семейная аудитория',durationSeconds:90,script,status:'В разработке'};
      updateCurrentStory(next);
      setNotice('Сценарий создан ('+result.provider+'). '+(sceneCount?sceneCount+' сцен. ':'')+'Проверь и отредактируй текст.');
    }catch(e){setError('Не удалось написать сценарий: '+e.message)}finally{setAiBusy('')}
  }
  async function generateFramesFromStory(){
    setAiBusy('breakdown');setError('');setNotice('');
    try{
      const prompt=[
        'Ты — режиссёр раскадровки комиксов. Преврати сценарий в визуально связную последовательность кадров.',
        'Название: '+story.title,
        'Синопсис: '+story.summary,
        'Сценарий: '+(story.script||story.summary||'Создай короткую последовательность по синопсису.'),
        'Персонажи: '+storyCharacters.map(c=>c.name+': '+c.role+'; '+c.trait).join('; '),
        'Сделай 8–12 кадров, чтобы показать весь сюжет, включая хук, развитие, визуальные гэги, кульминацию и финал. Один кадр — один визуальный момент. Не добавляй текст, надписи или диалоговые облака в изображения.',
        'Верни ОБЫЧНЫЙ ТЕКСТ, НЕ JSON и НЕ Markdown. Используй для каждого кадра ровно формат:',
        'КАДР 1 | ДЛИТЕЛЬНОСТЬ: 4 | СЦЕНА: 1 | ПЛАН: общий',
        'ОПИСАНИЕ: подробное описание кадра на русском: композиция, персонажи, конкретное действие, эмоции, окружение, свет и визуальный стиль.',
        'КАДР 2 | ДЛИТЕЛЬНОСТЬ: 3 | СЦЕНА: 1 | ПЛАН: крупный',
        'ОПИСАНИЕ: ...',
        'Продолжай до 8–12 кадров. Описание каждого кадра — 2–4 содержательных предложения. Не используй кавычки вокруг описаний. Не добавляй вступление или заключение.'
      ].join('\n\n');
      const result=await requestText('scene_breakdown',prompt);
      const raw=String(result.text||'').trim();
      const chunks=raw.split(/(?:^|\n)\s*КАДР\s*\d+\s*\|/i).filter(x=>x.trim());
      const frames=chunks.map((chunk,index)=>{
        const header=chunk.split('\n')[0];
        const duration=Number((header.match(/ДЛИТЕЛЬНОСТЬ\s*:\s*(\d+)/i)||[])[1])||4;
        const scene=Number((header.match(/СЦЕНА\s*:\s*(\d+)/i)||[])[1])||1;
        const shotType=(header.match(/ПЛАН\s*:\s*([^\n|]+)/i)||[])[1]?.trim()||'';
        const description=chunk.replace(/^[^\n]*\n?/,'').replace(/^\s*ОПИСАНИЕ\s*:\s*/i,'').trim();
        return {id:crypto.randomUUID(),description,duration:Math.max(1,Math.min(30,duration)),imageUrl:'',scene,shotType};
      }).filter(f=>f.description.length>20);
      if(frames.length<4)throw Error('Модель вернула слишком мало кадров или не соблюла текстовый формат. Попробуй ещё раз.');
      update('frames',[...data.frames.filter(frame=>frame.storyId!==story.id),...frames.slice(0,16).map(frame=>({...frame,storyId:story.id}))]);
      setPage('storyboard');setNotice('Раскадровка создана: '+frames.length+' кадров ('+result.provider+').');
    }catch(e){setError('Не удалось разбить сценарий на кадры: '+e.message)}finally{setAiBusy('')}
  }
  async function improveFrameDescription(frame){setAiBusy(frame.id);setError('');try{const prompt='Rewrite as detailed Russian image-generation prompt. Preserve action and characters. Include composition, camera angle, environment, lighting, expressions and visual continuity. No text. Episode: '+story.title+'. Cast: '+storyCharacters.map(c=>c.name+': '+c.role+'; '+c.trait).join('; ')+'. Current panel: '+frame.description;const result=await requestText('frame_prompt',prompt);patch('frames',frame.id,{description:result.text});setNotice('Описание улучшено моделью '+result.provider+'.')}catch(e){setError(e.message)}finally{setAiBusy('')}}
  async function login(e){
    e.preventDefault();setLoggingIn(true);setLoginError('');
    try{
      const r=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})});
      const result=await r.json();
      if(!r.ok)throw Error(result.error||'Не удалось войти');
      setAuthenticated(true);setPassword('');setLoading(true);
      const project=await fetch('/api/project');
      if(!project.ok)throw Error('Не удалось загрузить проект');
      const loaded=normalizeProject(await project.json());setData(loaded);setActiveStoryId(loaded.stories[0]?.id||'');
    }catch(err){setLoginError(err.message)}
    finally{setLoading(false);setLoggingIn(false)}
  }
  async function logout(){
    await fetch('/api/logout',{method:'POST'});
    setAuthenticated(false);setData(empty);setSaveState('Выполнен выход');
  }
  useEffect(()=>{
    if(loading || !authenticated)return;
    setSaveState('Есть несохранённые изменения');
    const snapshot=JSON.stringify(data);
    const timer=setTimeout(()=>{
      saveQueue.current=saveQueue.current.catch(()=>{}).then(async()=>{
        try{const r=await fetch('/api/project',{method:'PUT',headers:{'Content-Type':'application/json'},body:snapshot});const result=await r.json().catch(()=>({}));if(!r.ok)throw Error(result.error||'Ошибка сохранения');setSaveState('Сохранено на сервере')}
        catch(e){setSaveState('Не удалось сохранить');setError('Сохранение проекта: '+e.message)}
      });
    },650);
    return ()=>clearTimeout(timer);
  },[data,loading,authenticated]);
  const update=(key,items)=>setData(d=>({...d,[key]:items}));
  const patch=(key,id,changes)=>update(key,data[key].map(x=>x.id===id?{...x,...changes}:x));
  function updateCurrentStory(changes){if(!story.id)return;update('stories',data.stories.map(item=>item.id===story.id?{...item,...changes}:item));}
  function addStory(){const item={id:crypto.randomUUID(),title:'Новый комикс',summary:'',script:'',status:'Идея',genre:'Визуальная комедия',targetAudience:'Семейная аудитория',durationSeconds:60,characterIds:[]};setData(d=>({...d,stories:[...d.stories,item]}));setActiveStoryId(item.id);setStoryIdea('');setPage('stories');setNotice('Создан новый комикс. Добавь к нему героев и сценарий.');setError('');}
  function deleteStory(id){const target=data.stories.find(item=>item.id===id);if(!target||!window.confirm('Удалить комикс «'+target.title+'» вместе с его кадрами и планами Reels?'))return;let remaining=data.stories.filter(item=>item.id!==id);if(!remaining.length)remaining=[{id:crypto.randomUUID(),title:'Новый комикс',summary:'',script:'',status:'Идея',genre:'Визуальная комедия',targetAudience:'Семейная аудитория',durationSeconds:60,characterIds:[]}];setData(d=>({...d,stories:remaining,frames:d.frames.filter(frame=>frame.storyId!==id),shots:d.shots.filter(shot=>shot.storyId!==id),assets:d.assets.filter(asset=>asset.storyId!==id)}));if(activeStoryId===id)setActiveStoryId(remaining[0].id);setNotice('Комикс удалён. Общая библиотека героев сохранена.');}
  function addCharacter(){const character={id:crypto.randomUUID(),name:'Новый персонаж',color:'#9fa8da',role:'Роль',trait:'Характер'};setData(d=>({...d,characters:[...d.characters,character],stories:d.stories.map(item=>item.id===story.id?{...item,characterIds:[...(item.characterIds||[]),character.id]}:item)}));}
  function assignCharacter(id){if(!id||!story.id)return;updateCurrentStory({characterIds:[...new Set([...(story.characterIds||[]),id])]});}
  function removeCharacterFromStory(id){updateCurrentStory({characterIds:(story.characterIds||[]).filter(characterId=>characterId!==id)});}

  function saveFrameImage(frame,imageUrl,source){
    const asset={id:crypto.randomUUID(),name:'Кадр: '+String(frame.description||'Без названия').slice(0,90),type:'image',url:imageUrl,imageUrl,source,frameId:frame.id,storyId:frame.storyId||story.id||'main',createdAt:new Date().toISOString()};
    setData(d=>({...d,frames:d.frames.map(f=>f.id===frame.id?{...f,imageUrl}:f),assets:[...(d.assets||[]).filter(a=>a.imageUrl!==imageUrl),asset]}));
  }
  const total=useMemo(()=>storyShots.reduce((n,s)=>n+Number(s.duration||0),0),[storyShots]);
  function addFrame(){update('frames',[...data.frames,{id:crypto.randomUUID(),storyId:story.id,description:'Новый кадр',duration:3,imageUrl:''}])}
  function framePrompt(frame){
    const cast=storyCharacters.map(c=>`${c.name}: ${c.role}; ${c.trait}`).join('; ');
    return [
      'Premium stylized 3D animated comic illustration, cinematic lighting, expressive character acting, clean composition, consistent character design.',
      'Single comic panel only. No text, captions, speech bubbles or watermark.',
      story?.title?'Episode: '+story.title:'',
      cast?'Character guide: '+cast:'',
      'Scene: '+String(frame.description||'').slice(0,1500)
    ].filter(Boolean).join('\n\n');
  }
  async function generatePerchance(frame){
    const prompt=framePrompt(frame);
    try{await navigator.clipboard.writeText(prompt)}catch{}
    window.open('https://perchance.org/ai-text-to-image-generator','_blank','noopener,noreferrer');
    setNotice('Perchance открыт в отдельной вкладке. Текст кадра скопирован: вставьте его в генератор, скачайте изображение и загрузите файл кнопкой «Загрузить изображение» в этом кадре.');
  }
  async function uploadFrameImage(frame,file){
    if(!file)return;
    if(!/^image\/(png|jpeg|webp)$/.test(file.type)){setError('Загрузите изображение PNG, JPEG или WebP.');return}
    if(file.size>9*1024*1024){setError('Файл слишком большой. Максимум 9 МБ.');return}
    setError('');
    try{
      const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Не удалось прочитать файл'));reader.readAsDataURL(file)});
      const r=await fetch('/api/media/import',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({dataUrl})});
      const result=await r.json();
      if(!r.ok)throw Error(result.error||'Не удалось загрузить изображение');
      saveFrameImage(frame,result.imageUrl,'Загрузка файла');
      setNotice('Изображение сохранено в Материалах и привязано к кадру комикса.');
    }catch(e){setError(e.message)}
  }
  async function generateFrame(frame){
    if(imageProvider==='perchance'){generatePerchance(frame);return}
    setNotice('');
    setGeneratingFrames(s=>({...s,[frame.id]:true}));setError('');
    try{
      let imageUrl;
      {
        const r=await fetch('/api/images/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({frameId:frame.id,provider:imageProvider})});
        const result=await r.json();
        if(!r.ok)throw Error(result.error||'Не удалось сгенерировать изображение');
        imageUrl=result.imageUrl;
      }
      if(imageUrl.startsWith('data:image/')){
        const saved=await fetch('/api/media/import',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({dataUrl:imageUrl})});
        const savedResult=await saved.json();
        if(!saved.ok)throw Error(savedResult.error||'Не удалось сохранить изображение');
        imageUrl=savedResult.imageUrl;
      }
      saveFrameImage(frame,imageUrl,'AI: '+imageProvider);
      setNotice('Изображение сохранено в Материалах и привязано к кадру комикса.');
    }catch(e){setError(e.message)}
    finally{setGeneratingFrames(s=>({...s,[frame.id]:false}))}
  }
  function addShot(){const frame=storyFrames[0];update('shots',[...data.shots,{id:crypto.randomUUID(),storyId:story.id,title:frame?.description||'Новый план',duration:frame?.duration||3,camera:'',sound:'',frameId:frame?.id||''}])}
  function syncReels(){const next=storyFrames.map((frame,i)=>{const old=storyShots.find(shot=>shot.frameId===frame.id)||storyShots[i];return {id:old?.id||crypto.randomUUID(),storyId:story.id,frameId:frame.id,title:frame.description,duration:Number(frame.duration)||3,camera:old?.camera||'Slow push-in',sound:old?.sound||''};});update('shots',[...data.shots.filter(shot=>shot.storyId!==story.id),...next]);}
  function exportReelsCsv(){
    const rows=[['Shot','Comic frame','Description','Duration (sec)','Camera','Sound']];
    storyShots.forEach((s,i)=>{const frame=storyFrames.find(f=>f.id===s.frameId);rows.push([i+1,frame?storyFrames.indexOf(frame)+1:'',s.title,s.duration,s.camera,s.sound])});
    const csv=String.fromCharCode(0xfeff)+rows.map(row=>row.map(v=>String.fromCharCode(34)+String(v??'').replaceAll(String.fromCharCode(34),String.fromCharCode(34,34))+String.fromCharCode(34)).join(',')).join(String.fromCharCode(13,10));
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='pixel-squad-reels.csv';a.click();URL.revokeObjectURL(url);
  }
  function exportJson(){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.href=u;a.download='pixel-squad-project.json';a.click();URL.revokeObjectURL(u)}
  async function importJson(file){try{const d=JSON.parse(await file.text());if(!['characters','stories','frames','shots','assets'].every(k=>Array.isArray(d[k])))throw Error();const normalized=normalizeProject(d);setData(normalized);setActiveStoryId(normalized.stories[0]?.id||'');setError('')}catch{setError('Файл проекта имеет неверный формат')}}
  const title=nav.find(x=>x[0]===page)?.[1]||'Обзор';
  if(loading)return <div className="loading">PIXEL SQUAD <span>Загрузка проекта…</span></div>;
  if(!authenticated)return <div className="loginpage"><form className="loginbox" onSubmit={login}><div className="brand">PIXEL <i>SQUAD</i><small>STUDIO</small></div><div className="eyebrow">PRIVATE PRODUCTION WORKSPACE</div><h1>Вход в студию</h1><p>Введите пароль, чтобы открыть проекты и материалы Pixel Squad.</p><input autoFocus type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Пароль" required/><button disabled={loggingIn||!password}>{loggingIn?'Входим…':'Войти'}</button>{loginError&&<div className="error">{loginError}</div>}</form></div>;
  return <div className="layout"><aside className="sidebar"><div className="brand">PIXEL <i>SQUAD</i><small>STUDIO</small></div><nav>{nav.map(([id,label])=><button className={page===id?'active':''} key={id} onClick={()=>setPage(id)}>{label}</button>)}</nav><div className="sidefoot">COMIC-FIRST WORKSPACE<br/>v0.2 · Server sync</div></aside><main className="main"><header className="top"><div><div className="eyebrow">PIXEL SQUAD / PRODUCTION</div><h1>{title}</h1><small className="save">{saveState}</small></div><div className="toolbar"><label className="comic-switch">Комикс<select value={story.id||''} onChange={e=>setActiveStoryId(e.target.value)}>{data.stories.map(item=><option key={item.id} value={item.id}>{item.title||'Без названия'}</option>)}</select></label><button onClick={addStory}>+ Комикс</button><button className="ghost" onClick={exportJson}>Экспорт JSON</button><button className="ghost" onClick={logout}>Выйти</button><label className="button ghost">Импорт<input hidden type="file" accept=".json" onChange={e=>e.target.files[0]&&importJson(e.target.files[0])}/></label></div></header>{error&&<div className="error">{error}</div>}{notice&&<div className="notice">{notice}</div>}
{page==='home'&&<><section className="hero"><div className="eyebrow">CURRENT EPISODE</div><h2>{story.title||'Новая история'}</h2><p>{story.summary||'Добавьте синопсис в разделе «Истории».'}</p><span className="tag">{story.status||'Идея'}</span></section><div className="stats">{[['Герои комикса',storyCharacters.length],['Кадры комикса',storyFrames.length],['Планы Reels',storyShots.length]].map(x=><div className="stat" key={x[0]}><strong>{x[1]}</strong><span>{x[0]}</span></div>)}</div><section className="panel"><h2>Производственный процесс</h2><div className="steps">{[['01','Библиотека персонажей','Референсы, цвета и характеры'],['02','История и комикс','Раскадровка — источник истины'],['03','Reels Studio','Адаптация кадров в вертикальное видео'],['04','Экспорт','Подготовка материалов к публикации']].map(x=><div className="step" key={x[0]}><b>{x[0]}</b><div><strong>{x[1]}</strong><small>{x[2]}</small></div></div>)}</div></section></>}
{page==='characters'&&<section className="panel"><div className="sectionhead"><div><h2>Герои комикса «{story.title}»</h2><p>У каждого комикса собственный состав. Персонажей можно повторно использовать в других историях.</p></div><div className="cast-actions"><select value="" onChange={e=>assignCharacter(e.target.value)}><option value="">Добавить из библиотеки…</option>{data.characters.filter(c=>!(story.characterIds||[]).includes(c.id)).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><button onClick={addCharacter}>+ Новый герой</button></div></div>{storyCharacters.length===0&&<div className="empty-assets">В этом комиксе пока нет героев. Создай нового или добавь персонажа из библиотеки.</div>}<div className="cards">{storyCharacters.map(c=><article className="character" key={c.id}><div className="avatar" style={{background:c.color}}>{c.name.slice(0,1)}</div><div className="grow"><input value={c.name} onChange={e=>patch('characters',c.id,{name:e.target.value})}/><input value={c.role} onChange={e=>patch('characters',c.id,{role:e.target.value})} placeholder="Роль"/><input value={c.trait} onChange={e=>patch('characters',c.id,{trait:e.target.value})} placeholder="Характер"/><input aria-label="Цвет" type="color" value={c.color} onChange={e=>patch('characters',c.id,{color:e.target.value})}/></div><button className="remove" title="Убрать героя только из этого комикса" onClick={()=>removeCharacterFromStory(c.id)}>Убрать</button></article>)}</div><p className="library-note">В библиотеке: {data.characters.length} персонажей. Удаление из состава не удаляет героя из других комиксов.</p></section>}
{page==='stories'&&<section className="panel">
  <div className="sectionhead"><div><h2>Комиксы и сценарии</h2><p>Каждый комикс хранит собственный сценарий, героев, кадры и планы Reels.</p></div><button onClick={addStory}>+ Создать комикс</button></div>
  <div className="comic-list">{data.stories.map(item=><article className={item.id===story.id?'comic-card selected':'comic-card'} key={item.id}><button className="comic-select" onClick={()=>setActiveStoryId(item.id)}><strong>{item.title||'Без названия'}</strong><small>{item.status||'Идея'} · {(item.characterIds||[]).length} героев · {data.frames.filter(frame=>frame.storyId===item.id).length} кадров</small></button><button className="remove" onClick={()=>deleteStory(item.id)}>Удалить</button></article>)}</div>
  <div className="comic-editor"><div className="eyebrow">РЕДАКТИРОВАНИЕ ВЫБРАННОГО КОМИКСА</div>
    <label>Название<input value={story.title||''} onChange={e=>updateCurrentStory({title:e.target.value})}/></label>
    <label>Идея / пожелания для AI<textarea rows="3" value={storyIdea} onChange={e=>setStoryIdea(e.target.value)} placeholder="Например: разноцветные пиксели пытаются устроить пикник во время ветра…"/></label>
    <label className="provider-select">AI для текста<select value={textProvider} onChange={e=>setTextProvider(e.target.value)}><option value="auto">Автоматически (резервные модели)</option><option value="gemini">Google Gemini</option><option value="groq">Groq</option><option value="openrouter">OpenRouter</option><option value="cloudflare">Cloudflare Workers AI</option></select></label>
    <div className="ai-actions"><button disabled={!!aiBusy} onClick={generateStory}>{aiBusy==='story'?'Пишем историю…':'✦ Сгенерировать сценарий'}</button><button className="ghost" disabled={!!aiBusy||!story.summary} onClick={generateFramesFromStory}>{aiBusy==='breakdown'?'Разбиваем…':'Разбить сценарий на кадры'}</button></div>
    <label>Синопсис<textarea rows="4" value={story.summary||''} onChange={e=>updateCurrentStory({summary:e.target.value})}/></label>
    <label>Полный сценарий — сцены, действия, визуальные гэги<textarea rows="18" value={story.script||''} onChange={e=>updateCurrentStory({script:e.target.value})} placeholder="Напиши сценарий или сгенерируй его с помощью AI."/></label>
    <div className="script-meta"><span>{story.genre||'Комедия'}</span><span>{story.durationSeconds||90} сек.</span><span>{story.targetAudience||'Семейная аудитория'}</span></div>
    <label>Статус<select value={story.status||'Идея'} onChange={e=>updateCurrentStory({status:e.target.value})}>{['Идея','В разработке','Готово'].map(status=><option key={status}>{status}</option>)}</select></label>
  </div>
</section>}
{page==='storyboard'&&<section className="panel"><div className="sectionhead"><div><h2>Раскадровка комикса</h2><p>Визуальный рассказ без текста и реплик внутри кадров.</p><label className="provider-select">Генератор изображений<select value={imageProvider} onChange={e=>setImageProvider(e.target.value)}><option value="perchance">Perchance — бесплатно, внешняя вкладка</option><option value="pollinations">Pollinations — API, требуется ключ</option><option value="cloudflare">Cloudflare FLUX — бесплатная дневная квота*</option><option value="openai">OpenAI — платный API</option></select></label></div><button onClick={addFrame}>+ Добавить кадр</button></div><div className="frames">{storyFrames.map((f,i)=><article className="frame" key={f.id}><b className="number">{String(i+1).padStart(2,'0')}</b><div className="grow"><textarea rows="3" value={f.description} onChange={e=>patch('frames',f.id,{description:e.target.value})}/><div className="frame-tools"><button className="ghost generate-button" disabled={!!aiBusy} onClick={()=>improveFrameDescription(f)}>{aiBusy===f.id?'Улучшаем…':'✎ Улучшить описание'}</button><button className="ghost generate-button" disabled={!!generatingFrames[f.id]||!String(f.description||'').trim()} onClick={()=>generateFrame(f)}>{generatingFrames[f.id]?'Генерируем…':'✦ Сгенерировать изображение'}</button><small>Провайдер: {imageProvider==='perchance'?'Perchance (внешний сайт)':imageProvider==='pollinations'?'Pollinations':imageProvider==='cloudflare'?'Cloudflare FLUX':'OpenAI'}</small></div><small>Изображение: URL или ссылка на генерацию</small><input value={f.imageUrl||''} placeholder="https://… или /api/media/…" onChange={e=>patch('frames',f.id,{imageUrl:e.target.value})}/>{f.imageUrl&&<img className="frameimage" src={f.imageUrl} alt={'Кадр '+(i+1)}/>}<label className="upload-image">Загрузить изображение<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{uploadFrameImage(f,e.target.files?.[0]);e.target.value=''}}/></label></div><div className="frameend"><label>Секунды<input type="number" min="1" max="30" value={f.duration} onChange={e=>patch('frames',f.id,{duration:Number(e.target.value)})}/></label><button className="remove" onClick={()=>update('frames',data.frames.filter(x=>x.id!==f.id))}>Удалить</button></div></article>)}</div></section>}
{page==='reels'&&<section className="panel"><div className="sectionhead"><div><h2>Reels Studio</h2><p>Планы создаются из кадров комикса. Комикс остаётся источником содержания.</p></div><div className="toolbar"><button className="ghost" onClick={syncReels}>Обновить из комикса</button><button className="ghost" onClick={exportReelsCsv}>Экспорт CSV</button><button onClick={addShot}>+ План</button></div></div><div className="shots">{storyShots.map((s,i)=><article className="shot" key={s.id}><b className="number">{String(i+1).padStart(2,'0')}</b><div className="grow"><input value={s.title} onChange={e=>patch('shots',s.id,{title:e.target.value})}/><label className="frame-select">Кадр комикса<select value={s.frameId||''} onChange={e=>{const frame=data.frames.find(f=>f.id===e.target.value);patch('shots',s.id,{frameId:e.target.value,title:frame?.description||s.title,duration:frame?.duration||s.duration})}}><option value="">Не привязан</option>{storyFrames.map((f,j)=><option key={f.id} value={f.id}>Кадр {j+1}: {f.description.slice(0,70)}</option>)}</select></label><div className="shotfields"><label>Длительность, сек.<input type="number" min="1" value={s.duration} onChange={e=>patch('shots',s.id,{duration:Number(e.target.value)})}/></label><label>Камера<input value={s.camera} onChange={e=>patch('shots',s.id,{camera:e.target.value})} placeholder="Push in"/></label><label>Звук<input value={s.sound} onChange={e=>patch('shots',s.id,{sound:e.target.value})} placeholder="Whoosh"/></label></div></div><button className="remove" onClick={()=>update('shots',data.shots.filter(x=>x.id!==s.id))}>×</button></article>)}</div><div className="total">Общая длительность: <strong>{total} сек.</strong> <span className="linked">{storyShots.filter(s=>s.frameId&&storyFrames.some(f=>f.id===s.frameId)).length} / {storyShots.length} кадров связаны</span></div></section>}
{page==='ai'&&<section className="panel"><div className="sectionhead"><div><h2>AI-центры</h2><p>Состояние подключений. Секретные ключи настраиваются только в Render Environment.</p></div><button className="ghost" onClick={()=>fetch('/api/ai/providers').then(r=>r.json()).then(setAiProviders).catch(e=>setError(e.message))}>Обновить статус</button></div><div className="ai-provider-grid"><article className="ai-provider-card"><h3>Генерация текста</h3>{(aiProviders?.text||[{id:'gemini',label:'Google Gemini',configured:false},{id:'groq',label:'Groq',configured:false},{id:'openrouter',label:'OpenRouter',configured:false},{id:'cloudflare',label:'Cloudflare Workers AI',configured:false}]).map(p=><div className="provider-config" key={p.id}><div className="provider-status"><span>{p.label}</span><b className={p.configured?'configured':'missing'}>{p.configured?'Ключ настроен':'Нет ключа'}</b></div><label>Идентификатор модели<input value={(data.aiModels||{})[p.id]||''} placeholder="Введите ID модели" onChange={e=>setData(d=>({...d,aiModels:{...(d.aiModels||{}),[p.id]:e.target.value}}))}/></label><small>Модель передаётся серверу при каждом запросе. Оставь пустым для модели по умолчанию.</small></div>)}</article><article className="ai-provider-card"><h3>Генерация изображений</h3>{(aiProviders?.images||[{id:'cloudflare',label:'Cloudflare FLUX',configured:false},{id:'pollinations',label:'Pollinations',configured:false},{id:'openai',label:'OpenAI',configured:false}]).map(p=><div className="provider-status" key={p.id}><span>{p.label}</span><b className={p.configured?'configured':'missing'}>{p.configured?'Подключён':'Нет ключа'}</b></div>)}<div className="provider-status"><span>Perchance</span><b className="configured">Внешний сайт</b></div></article></div><h3>Переменные Render</h3><p className="ai-help">Добавляй только те ключи, которые собираешься использовать. Не вставляй их в интерфейс студии или GitHub.</p><div className="env-list"><code>GEMINI_API_KEY</code><code>GROQ_API_KEY</code><code>OPENROUTER_API_KEY</code><code>CLOUDFLARE_ACCOUNT_ID</code><code>CLOUDFLARE_API_TOKEN</code><code>POLLINATIONS_API_KEY</code><code>OPENAI_API_KEY</code></div><p className="ai-help">Необязательные настройки моделей: GEMINI_TEXT_MODEL, GROQ_TEXT_MODEL, OPENROUTER_TEXT_MODEL, CLOUDFLARE_TEXT_MODEL, CLOUDFLARE_IMAGE_MODEL, POLLINATIONS_IMAGE_MODEL, OPENAI_IMAGE_MODEL. Если модель не указана, сервер использует значения по умолчанию.</p><p><a href="https://dashboard.render.com/web/srv-dc9rcjuk1f9s73fspkp0" target="_blank" rel="noreferrer">Открыть переменные Render ↗</a></p></section>}
{page==='assets'&&<section className="panel"><div className="sectionhead"><div><h2>Библиотека материалов</h2><p>Изображения, тексты и ссылки проекта. Изображения из AI и загрузок автоматически добавляются сюда.</p></div><button onClick={()=>update('assets',[...data.assets,{id:crypto.randomUUID(),storyId:story.id,name:'Новый материал',url:'',type:'link'}])}>+ Материал</button></div>{data.assets.length===0&&<div className="empty-assets">Пока нет материалов. Сгенерируй изображение в раскадровке или загрузи файл — он появится здесь автоматически.</div>}<div className="asset-grid">{storyAssets.map(a=><article className="asset-card" key={a.id}>{a.imageUrl||a.type==='image'?<img src={a.imageUrl||a.url} alt={a.name}/>:null}<div className="asset-card-body"><input value={a.name} onChange={e=>patch('assets',a.id,{name:e.target.value})}/><small>{a.source||a.type||'Материал'}{a.frameId?' · Кадр комикса':''}</small>{(a.imageUrl||a.url)&&<a href={a.imageUrl||a.url} target="_blank" rel="noreferrer">Открыть оригинал ↗</a>}<input value={a.url||''} placeholder="Ссылка / URL" onChange={e=>patch('assets',a.id,{url:e.target.value})}/></div><button className="remove" onClick={()=>update('assets',data.assets.filter(x=>x.id!==a.id))}>Удалить</button></article>)}</div></section>}
<footer>PIXEL SQUAD STUDIO <span>Данные проекта синхронизируются с сервером.</span></footer></main></div>;
}
createRoot(document.getElementById('root')).render(<App/>);