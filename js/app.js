const toast=m=>{try{if(JSON.parse(localStorage.getItem('aragornUserPrefsV1')||'{}').notifications===false)return}catch(e){}let t=document.getElementById('toast');t.textContent=m;t.style.display='block';clearTimeout(window.x);window.x=setTimeout(()=>t.style.display='none',2200)};

const seriesPanel=document.getElementById('seriesPanel');
const seasonTabs=document.getElementById('seasonTabs');
const episodes=document.getElementById('episodes');
const seriesTitle=document.getElementById('seriesTitle');
const seriesCover=document.getElementById('seriesCover');
const seriesDescription=document.getElementById('seriesDescription');

let currentSeries=null,currentSeason=null,currentEpisodeIndex=0;

function openSeries(name){
  const s=window.seriesData[name];
  if(!s){toast('Esta serie todavía no tiene capítulos configurados.');return}
  currentSeries=name;
  seriesTitle.textContent=name;
  seriesCover.src=s.cover;
  seriesDescription.textContent=s.description;
  seasonTabs.innerHTML='';
  Object.keys(s.seasons).forEach((season,i)=>{
    const b=document.createElement('button');
    b.className='season-tab'+(i===0?' active':'');
    b.textContent='Temporada '+season;
    b.onclick=()=>showSeason(Number(season),b);
    seasonTabs.appendChild(b);
  });
  seriesPanel.classList.add('show');
  if(!seasonTabs.firstChild){currentSeason=null;episodes.innerHTML='<div class="empty-state">Todavía no hay capítulos. Agrégalos desde el panel de administración.</div>';return}
  showSeason(Number(Object.keys(s.seasons)[0]),seasonTabs.firstChild);
}
function showSeason(season,button){
  currentSeason=season;
  document.querySelectorAll('.season-tab').forEach(x=>x.classList.remove('active'));
  button.classList.add('active');
  episodes.innerHTML='';
  window.seriesData[currentSeries].seasons[season].forEach((ep,i)=>{
    const row=document.createElement('div');
    row.className='episode';
    row.innerHTML='<div class="ep-num">'+(i+1)+'</div><div class="ep-info"><strong>'+ep[0]+' — '+ep[1]+'</strong><small>Temporada '+season+'</small></div><button class="ep-play">▶ Ver</button>';
    row.onclick=e=>{if(!e.target.closest('.season-tab'))playEpisode(i)};
    episodes.appendChild(row);
  });
}
function getSavedList(){
  try{return JSON.parse(localStorage.getItem('aragornMiLista')||'[]')}catch(e){return []}
}
function setSavedList(list){
  localStorage.setItem('aragornMiLista',JSON.stringify(list));
}
function saveToMyList(series,season,index){
  const ep=window.seriesData[series]?.seasons?.[season]?.[index];
  if(!ep)return false;
  const key=series+'|'+season+'|'+ep[0];
  const list=getSavedList();
  const exists=list.some(x=>x.key===key);
  if(!exists) list.push({key,series,season,index,title:ep[0],name:ep[1],savedAt:Date.now()});
  setSavedList(list);
  updateMyListButton();
  toast(exists?'Ya estaba guardado en Mi Lista ✓':'Guardado en Mi Lista ✓');
  return true;
}
function removeFromMyList(series,season,index){
  const ep=window.seriesData[series]?.seasons?.[season]?.[index];
  if(!ep)return;
  const key=series+'|'+season+'|'+ep[0];
  setSavedList(getSavedList().filter(x=>x.key!==key));
  updateMyListButton();
  toast('Quitado de Mi Lista');
}
function isSaved(series,season,index){
  const ep=window.seriesData[series]?.seasons?.[season]?.[index];
  if(!ep)return false;
  return getSavedList().some(x=>x.key===series+'|'+season+'|'+ep[0]);
}
function updateMyListButton(){
  const b=document.getElementById('list');
  if(!b)return;
  const n=getSavedList().length;
  b.textContent=n?('✓ Mi Lista ('+n+')'):'＋ Mi Lista';
}
function getProgressKey(series,season,index){
  const ep=window.seriesData[series]?.seasons?.[season]?.[index];
  return ep?('aragornProgreso|'+series+'|'+season+'|'+ep[0]):'';
}
function getProgress(series,season,index){
  const key=getProgressKey(series,season,index);
  if(!key)return 0;
  return Number(localStorage.getItem(key)||0);
}
function saveProgress(series,season,index,time){
  if(!Number.isFinite(time) || time<2)return;
  localStorage.setItem(getProgressKey(series,season,index),String(Math.floor(time)));
}
function clearProgress(series,season,index){
  const key=getProgressKey(series,season,index);
  if(key)localStorage.removeItem(key);
}
function getVideoUrl(source){
  if(typeof source==='string')return source;
  if(source instanceof Blob){
    return URL.createObjectURL(source);
  }
  return '';
}
async function downloadCurrentVideo(){
  const ep=window.seriesData[currentSeries].seasons[currentSeason][currentEpisodeIndex];
  const source=[].concat(ep[2]||[])[0];
  if(!source){toast('No hay un video disponible para descargar.');return}
  const url=getVideoUrl(source);
  if(!url){toast('No se pudo preparar el video.');return}
  const a=document.createElement('a');
  a.href=url;
  a.download=(currentSeries+' - '+ep[0]).replace(/[\\/:*?"<>|]/g,'')+'.mp4';
  a.rel='noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast(source instanceof Blob?'Descarga iniciada ✓':'Si el servidor no permite descargas, el navegador abrirá el video.');
  if(source instanceof Blob)setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function playEpisode(index){
  currentEpisodeIndex=index;
  const ep=window.seriesData[currentSeries].seasons[currentSeason][index];
  document.getElementById('playerTitle').textContent=currentSeries+' — '+ep[0];
  document.getElementById('playerInfo').textContent=ep[1]+' · Temporada '+currentSeason;
  const video=document.getElementById('videoPlayer');
  const servidores=[].concat(ep[2]||[]).filter(Boolean);
  let caja=document.getElementById('servers');
  if(!caja){
    caja=document.createElement('div');
    caja.id='servers';
    caja.className='player-actions';
    caja.style.marginBottom='10px';
    document.getElementById('playerInfo').after(caja);
  }
  caja.innerHTML='';
  let acciones=document.getElementById('videoActions');
  if(!acciones){
    acciones=document.createElement('div');
    acciones.id='videoActions';
    acciones.className='player-actions video-actions';
    caja.after(acciones);
  }
  acciones.innerHTML='';
  const guardar=document.createElement('button');
  guardar.id='saveEpisode';
  guardar.textContent=isSaved(currentSeries,currentSeason,index)?'✓ Guardado en Mi Lista':'＋ Guardar en Mi Lista';
  guardar.onclick=()=>isSaved(currentSeries,currentSeason,index)
    ?removeFromMyList(currentSeries,currentSeason,index)
    :saveToMyList(currentSeries,currentSeason,index);
  const descargar=document.createElement('button');
  descargar.textContent='⬇ Descargar video';
  descargar.onclick=downloadCurrentVideo;
  const borrarProgreso=document.createElement('button');
  borrarProgreso.textContent='↺ Reiniciar progreso';
  borrarProgreso.onclick=()=>{clearProgress(currentSeries,currentSeason,index);video.currentTime=0;toast('Progreso reiniciado');};
  acciones.append(guardar,descargar,borrarProgreso);

  const desdeGuardado=Math.max(0,getProgress(currentSeries,currentSeason,index));
  function usar(n,desde){
    [...caja.children].forEach((b,i)=>b.style.background=i===n?'#701bd4':'');
    video.onerror=()=>{
      if(n+1<servidores.length){toast('Falló el servidor '+(n+1)+', probando el '+(n+2));usar(n+1,desde);}
      else toast('Ningún servidor responde.');
    };
    video.onloadedmetadata=()=>{video.currentTime=Math.min(desde,Math.max(0,(video.duration||0)-1));};
    video.src=getVideoUrl(servidores[n]);
    video.load();
  }
  servidores.forEach((_,i)=>{
    const b=document.createElement('button');
    b.textContent='Servidor '+(i+1);
    b.onclick=()=>usar(i,video.currentTime);
    caja.appendChild(b);
  });
  const serie=currentSeries,temp=currentSeason;
  video.ontimeupdate=()=>{if(video.ended)return;saveProgress(serie,temp,index,video.currentTime);saveLast(serie,temp,index,video.currentTime,video.duration)};
  video.onended=()=>{clearProgress(serie,temp,index);saveLast(serie,temp,index,video.duration,video.duration);
    let auto=true;try{auto=JSON.parse(localStorage.getItem('aragornUserPrefsV1')||'{}').autoplay!==false}catch(e){}
    if(auto&&index+1<window.seriesData[serie].seasons[temp].length)playEpisode(index+1);};
  document.getElementById('playerModal').classList.add('show');
  if(servidores.length){
    usar(0,desdeGuardado);
    let auto=true;try{auto=JSON.parse(localStorage.getItem('aragornUserPrefsV1')||'{}').autoplay!==false}catch(e){}
    if(auto)video.play().catch(()=>{});
    if(desdeGuardado>5)toast('Continuando desde '+Math.floor(desdeGuardado/60)+' min ✓');
  }else{
    video.removeAttribute('src'); video.load();
    toast('Este capítulo no tiene un video configurado.');
  }
}
function saveLast(serie,season,index,time,dur){
  if(!(dur>0)||!(time>=2))return;
  let m={};try{m=JSON.parse(localStorage.getItem('aragornUltimo')||'{}')}catch(e){}
  m[serie]={season,index,pct:Math.min(100,Math.round(time/dur*100))};
  localStorage.setItem('aragornUltimo',JSON.stringify(m));
  paintProgress();
}
function paintProgress(){
  let m={};try{m=JSON.parse(localStorage.getItem('aragornUltimo')||'{}')}catch(e){}
  document.querySelectorAll('.card').forEach(c=>{
    const bar=c.querySelector('.progress i'); if(!bar)return;
    const x=m[c.dataset.title];
    bar.style.width=(x?x.pct:0)+'%';
    c.querySelector('strong').textContent=c.dataset.title+(x?' · T'+x.season+' E'+(x.index+1):'');
  });
}
function playFrom(serie,season,index){
  openSeries(serie);
  const tab=[...seasonTabs.children].find(b=>b.textContent==='Temporada '+season);
  if(!tab)return;
  showSeason(Number(season),tab);playEpisode(Number(index));
}
function closePlayer(){document.getElementById('videoPlayer').pause();document.getElementById('playerModal').classList.remove('show')}
paintProgress();
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  const open=[...document.querySelectorAll('.modal.show')];
  if(open.length){open.forEach(m=>m.classList.remove('show'));document.getElementById('videoPlayer').pause()}
  else seriesPanel.classList.remove('show');
});
function changeEpisode(delta){
  const list=window.seriesData[currentSeries].seasons[currentSeason];
  const next=currentEpisodeIndex+delta;
  if(next<0||next>=list.length){toast(delta>0?'Último capítulo de la temporada.':'Primer capítulo de la temporada.');return}
  playEpisode(next);
}
document.getElementById('closeSeries').onclick=()=>seriesPanel.classList.remove('show');
document.getElementById('closePlayer').onclick=closePlayer;
document.getElementById('prevEpisode').onclick=()=>changeEpisode(-1);
document.getElementById('nextEpisode').onclick=()=>changeEpisode(1);

document.getElementById('play').onclick=()=>openSeries('One Piece');
document.getElementById('list').onclick=()=>saveToMyList(currentSeries||'One Piece',currentSeason||1,currentEpisodeIndex||0);
document.getElementById('bell').onclick=()=>toast('No tienes notificaciones nuevas');

updateMyListButton();

document.querySelectorAll('.card').forEach(c=>c.onclick=()=>openSeries(c.dataset.title));

document.getElementById('modalPlay').onclick=()=>{
  document.getElementById('modal').classList.remove('show');
  openSeries('One Piece');
};

document.querySelectorAll('.filter').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.filter').forEach(x=>x.classList.remove('active'));
  b.classList.add('active');
  const f=b.dataset.f;
  let total=0;
  document.querySelectorAll('.main section:not(.hero)').forEach(sec=>{
    const trend=sec.querySelector('h2')?.textContent.includes('Tendencias');
    let n=0;
    sec.querySelectorAll('.card').forEach(c=>{
      const ok=f==='all'||(f==='Tendencias'?trend:c.dataset.type===f);
      c.style.display=ok?'block':'none'; if(ok)n++;
    });
    sec.style.display=n?'':'none'; total+=n;
  });
  if(!total)toast('Todavía no hay contenido en esta categoría.');
});

const genericModal=document.getElementById('modal');
document.getElementById('close').onclick=()=>genericModal.classList.remove('show');
genericModal.onclick=e=>{if(e.target===genericModal)genericModal.classList.remove('show')};
document.getElementById('playerModal').onclick=e=>{
  if(e.target===document.getElementById('playerModal')){
    closePlayer();
  }
};

// API pública para el panel de usuario.
window.openSeries = window.openSeries || openSeries;
window.playEpisode = window.playEpisode || playEpisode;
window.updateMyListButton = window.updateMyListButton || updateMyListButton;
