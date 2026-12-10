(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const toast = (msg) => window.toast ? window.toast(msg) : console.log(msg);
  const PROFILE_KEY='aragornUserProfileV1';
  const PREF_KEY='aragornUserPrefsV1';
  const getJSON=(k,f)=>{try{return JSON.parse(localStorage.getItem(k)) ?? f}catch{return f}};
  const setJSON=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const profile=()=>Object.assign({name:'Aragorn',email:'Usuario local',avatar:'AS'},getJSON(PROFILE_KEY,{}));
  const prefs=()=>Object.assign({autoplay:true,notifications:true},getJSON(PREF_KEY,{}));

  const modal=document.createElement('div');
  modal.id='userPanelModal';
  modal.className='modal user-panel-modal';
  modal.innerHTML=`<div class="dialog user-dialog">
    <button class="close" id="closeUserPanel">×</button>
    <div class="user-panel-head"><div class="user-avatar-big" id="userAvatarBig">AS</div><div><h2 id="userPanelTitle">Mi cuenta</h2><p id="userPanelSub">Configuración y actividad</p></div></div>
    <div class="user-tabs">
      <button class="user-tab active" data-ut="profile">Perfil</button>
      <button class="user-tab" data-ut="library">Biblioteca</button>
      <button class="user-tab" data-ut="settings">Configuración</button>
      <button class="user-tab" data-ut="notifications">Notificaciones</button>
    </div>
    <div id="userPanelBody"></div>
  </div>`;
  document.body.appendChild(modal);

  function open(tab='profile'){
    modal.classList.add('show');
    showTab(tab);
  }
  function close(){modal.classList.remove('show');}

  function showTab(tab){
    $$('.user-tab',modal).forEach(b=>b.classList.toggle('active',b.dataset.ut===tab));
    const body=$('#userPanelBody',modal);
    if(tab==='profile') return profileTab(body);
    if(tab==='library') return libraryTab(body);
    if(tab==='settings') return settingsTab(body);
    notificationsTab(body);
  }

  function profileTab(body){
    const p=profile();
    body.innerHTML=`<div class="user-card"><div class="user-card-icon">👤</div><div><strong>${esc(p.name)}</strong><small>${esc(p.email)}</small></div></div>
      <label class="user-label">Nombre<input id="profileName" class="user-input" value="${esc(p.name)}" maxlength="30"></label>
      <label class="user-label">Correo o identificación local<input id="profileEmail" class="user-input" value="${esc(p.email)}" maxlength="80"></label>
      <label class="user-label">Iniciales del avatar<input id="profileAvatar" class="user-input" value="${esc(p.avatar)}" maxlength="3"></label>
      <div class="user-actions"><button class="primary" id="saveProfile">Guardar perfil</button><button class="secondary" id="logoutUser">Salir</button></div>`;
    $('#saveProfile',body).onclick=()=>{
      const next={name:$('#profileName',body).value.trim()||'Aragorn',email:$('#profileEmail',body).value.trim()||'Usuario local',avatar:($('#profileAvatar',body).value.trim()||'AS').slice(0,3).toUpperCase()};
      setJSON(PROFILE_KEY,next); applyProfile(); toast('Perfil guardado ✓'); showTab('profile');
    };
    $('#logoutUser',body).onclick=()=>{sessionStorage.removeItem('aragornUserSession');toast('Sesión local cerrada');close();};
  }

  function getSaved(){try{return JSON.parse(localStorage.getItem('aragornMiLista')||'[]')}catch{return []}}
  function progressFor(item){return Number(localStorage.getItem('aragornProgreso|'+item.series+'|'+item.season+'|'+item.title)||0)}
  function libraryTab(body){
    const saved=getSaved();
    const cards=saved.length?saved.map((x,i)=>`<div class="user-list-row"><div><strong>${esc(x.series)}</strong><small>${esc(x.title)} · T${x.season}</small></div><div class="user-actions"><button data-open="${i}">▶ Ver</button><button data-remove="${i}">× Quitar</button></div></div>`).join(''):'<div class="empty-state">♡ Todavía no tienes capítulos en Mi Lista.</div>';
    const continueItems=[];
    Object.keys(window.seriesData||{}).forEach(series=>{
      const seasons=window.seriesData[series].seasons||{};
      Object.keys(seasons).forEach(season=>seasons[season].forEach((ep,index)=>{
        const t=progressFor({series,season,index,title:ep[0]});
        if(t>5) continueItems.push({series,season:Number(season),index,title:ep[0],time:t});
      }));
    });
    body.innerHTML=`<h3>Mi Lista</h3><div id="userSavedList">${cards}</div><h3 class="user-section-title">Continuar viendo</h3><div>${continueItems.length?continueItems.slice(0,8).map((x,i)=>`<div class="user-list-row"><div><strong>${esc(x.series)}</strong><small>${esc(x.title)} · ${Math.floor(x.time/60)} min</small></div><button data-continue="${i}">▶ Continuar</button></div>`).join(''):'<div class="empty-state">No hay reproducciones con progreso guardado.</div>'}</div>`;
    $$('#userSavedList [data-open]',body).forEach(b=>b.onclick=()=>{const x=saved[Number(b.dataset.open)]; close(); window.playFrom(x.series,x.season,x.index);});
    $$('#userSavedList [data-remove]',body).forEach(b=>b.onclick=()=>{const a=getSaved();a.splice(Number(b.dataset.remove),1);localStorage.setItem('aragornMiLista',JSON.stringify(a));toast('Quitado de Mi Lista');showTab('library');window.updateMyListButton?.();});
    $$('#userPanelBody [data-continue]',body).forEach(b=>b.onclick=()=>{const x=continueItems[Number(b.dataset.continue)];close();window.playFrom(x.series,x.season,x.index);});
  }

  function settingsTab(body){
    const p=prefs();
    body.innerHTML=`<label class="setting-row"><span><strong>Reproducción automática</strong><small>Intentar iniciar el capítulo al abrirlo.</small></span><input id="prefAutoplay" type="checkbox" ${p.autoplay?'checked':''}></label>
      <label class="setting-row"><span><strong>Notificaciones</strong><small>Mostrar avisos dentro de la página.</small></span><input id="prefNotifications" type="checkbox" ${p.notifications?'checked':''}></label>
      <div class="user-actions"><button class="primary" id="savePrefs">Guardar configuración</button><button class="secondary" id="resetUserData">Restablecer preferencias</button></div>
      <div class="note-user">Tus preferencias y Mi Lista se guardan en este navegador. No se comparten automáticamente entre dispositivos.</div>`;
    $('#savePrefs',body).onclick=()=>{setJSON(PREF_KEY,{autoplay:$('#prefAutoplay',body).checked,notifications:$('#prefNotifications',body).checked});toast('Configuración guardada ✓');};
    $('#resetUserData',body).onclick=()=>{if(!confirm('¿Restablecer las preferencias del usuario?'))return;localStorage.removeItem(PREF_KEY);toast('Preferencias restauradas');showTab('settings');};
  }

  function notificationsTab(body){
    body.innerHTML=`<div class="notification-item"><span>🔔</span><div><strong>Todo listo</strong><small>No tienes notificaciones nuevas.</small></div></div>
      <div class="notification-item"><span>💾</span><div><strong>Mi Lista</strong><small>Los capítulos guardados quedan disponibles en este navegador.</small></div></div>`;
  }

  function applyProfile(){
    const p=profile();
    const av=$('.avatar'); if(av) av.textContent=p.avatar;
    const big=$('#userAvatarBig'); if(big) big.textContent=p.avatar;
    $('#userPanelTitle',modal).textContent=p.name;
    $('#userPanelSub',modal).textContent=p.email;
  }

  // Navigation and top controls
  const navButtons=$$('.nav button');
  navButtons.forEach(b=>b.addEventListener('click',()=>{
    const label=b.querySelector('span:last-child').textContent.trim();
    navButtons.forEach(x=>x.classList.remove('active'));b.classList.add('active');
    if(label==='Inicio'){window.scrollTo({top:0,behavior:'smooth'});return;}
    if(label==='Buscar'){openSearch();return;}
    if(label==='Biblioteca'){openSearch();$('#searchInput').value='';return;}
    if(label==='Mi Lista'){open('library');return;}
    if(label==='Configuración'){open('settings');return;}
  }));
  $('#bell')?.addEventListener('click',()=>open('notifications'));
  $('.avatar')?.addEventListener('click',()=>open('profile'));
  $('#closeUserPanel').onclick=close;
  modal.addEventListener('click',e=>{if(e.target===modal)close();});
  $$('.user-tab',modal).forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.ut)));

  // Search overlay
  const search=document.createElement('div');search.id='searchOverlay';search.className='modal';search.innerHTML=`<div class="dialog search-dialog"><button class="close" id="closeSearch">×</button><h2>Buscar contenido</h2><input id="searchInput" class="user-input" placeholder="Escribe un título..." autocomplete="off"><div id="searchResults" class="search-results"></div></div>`;document.body.appendChild(search);
  function openSearch(){search.classList.add('show');$('#searchInput').focus();renderSearch('');}
  $('#closeSearch').onclick=()=>search.classList.remove('show');
  search.addEventListener('click',e=>{if(e.target===search)search.classList.remove('show');});
  function renderSearch(q){
    const term=q.trim().toLowerCase();
    const cards=$$('.card').filter(c=>!term||c.dataset.title.toLowerCase().includes(term)||c.textContent.toLowerCase().includes(term));
    $('#searchResults').innerHTML=cards.length?cards.map(c=>`<button class="search-result" data-title="${esc(c.dataset.title)}"><span>${esc(c.dataset.title)}</span><small>${esc(c.dataset.type)}</small></button>`).join(''):'<div class="empty-state">No encontramos contenido.</div>';
    $$('#searchResults .search-result').forEach(b=>b.onclick=()=>{search.classList.remove('show');window.openSeries?.(b.dataset.title);});
  }
  $('#searchInput').addEventListener('input',e=>renderSearch(e.target.value));

  // Make generic cards usable even when there is no episode data.
  $$('.card').forEach(c=>c.addEventListener('click',()=>{
    if(window.seriesData?.[c.dataset.title]) return;
    const m=$('#modal');if(!m)return;
    $('#mt').textContent=c.dataset.title;$('#mp').textContent='Contenido seleccionado. Puedes guardarlo en tu lista o abrirlo cuando tenga capítulos configurados.';$('#modalPlay').style.display='none';m.classList.add('show');
  }));

  // Make "Ver todo" buttons functional.
  $$('.view').forEach(v=>v.addEventListener('click',()=>{
    const section=v.closest('section'), solo=v.textContent.startsWith('Ver todo');
    $$('.main section:not(.hero)').forEach(x=>x.style.display=!solo||x===section?'':'none');
    v.textContent=solo?'← Volver':'Ver todo →';
  }));

  // Replace old demo exit behavior with a real user panel action.
  $('#exit')?.addEventListener('click',e=>{e.preventDefault();open('profile');});
  applyProfile();
})();
