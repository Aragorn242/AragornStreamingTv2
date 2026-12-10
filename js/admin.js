(() => {
  const sb = window.supabaseClient;
  const standalone = location.pathname.toLowerCase().endsWith('/admin.html') || location.pathname.toLowerCase().endsWith('admin.html');
  if (!standalone) return;

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clean = s => String(s ?? '').trim();
  const toast = m => { const t=$('adminToast'); if(t){t.textContent=m;t.style.display='block';clearTimeout(window.__adminToast);window.__adminToast=setTimeout(()=>t.style.display='none',2200);} };
  let currentTab='site';
  let editingContentId=null;

  if (!sb) {
    $('loginBox').innerHTML = `<div style="font-size:42px">⚙️</div><h1>Configurar backend</h1><p>El panel ya está preparado, pero todavía falta conectar Supabase.</p><p style="text-align:left;background:#1a1420;padding:12px;border-radius:10px;line-height:1.5">Abrí <b>js/supabase-config.js</b> y colocá tu Project URL y tu anon/public key. Después subí los archivos nuevamente a GitHub.</p>`;
    return;
  }

  async function isAdmin() {
    const { data:{user} } = await sb.auth.getUser();
    if (!user) return false;
    const { data, error } = await sb.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle();
    return !error && !!data;
  }

  async function boot() {
    const { data:{session} } = await sb.auth.getSession();
    if (session && await isAdmin()) showPanel(session.user);
    else showLogin();
  }

  function showLogin() {
    $('loginBox').style.display='block'; $('adminPanel').style.display='none';
    $('loginBtn').onclick = login;
    $('adminPass').onkeydown=e=>{if(e.key==='Enter')login()};
    $('adminUser').onkeydown=e=>{if(e.key==='Enter')login()};
  }

  async function login() {
    const email=clean($('adminUser').value), password=$('adminPass').value;
    const err=$('loginError'); err.textContent='';
    if(!email || !password){err.textContent='Ingresá correo y contraseña.';return;}
    const { error } = await sb.auth.signInWithPassword({email,password});
    if(error){err.textContent='No se pudo iniciar sesión. Verificá los datos.';return;}
    if(!await isAdmin()) { await sb.auth.signOut(); err.textContent='Esta cuenta no tiene permisos de administrador.'; return; }
    const { data:{user} }=await sb.auth.getUser(); showPanel(user);
  }

  async function logout(){ await sb.auth.signOut(); showLogin(); toast('Sesión cerrada'); }

  function showPanel(user){
    $('loginBox').style.display='none'; $('adminPanel').style.display='block';
    $('adminEmail').textContent=user?.email || '';
    $('logoutBtn').onclick=logout;
    document.querySelectorAll('.admin-tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.admin-tab').forEach(x=>x.classList.remove('active'));b.classList.add('active');currentTab=b.dataset.tab;renderTab();});
    renderTab();
  }

  async function renderTab(){
    if(currentTab==='site') return renderSite();
    if(currentTab==='content') return renderContent();
    return renderEpisodes();
  }

  async function renderSite(){
    const body=$('adminBody');
    const {data,error}=await sb.from('site_settings').select('*').eq('id',1).maybeSingle();
    if(error){body.innerHTML='<p>No se pudo cargar la configuración.</p>';return;}
    const x=data||{};
    body.innerHTML=`<h3>Configuración de la página</h3>
      <label>Nombre de la página<input id="siteName" class="admin-input" value="${esc(x.site_name||'AragornStreamingTV')}"></label>
      <label>Título principal<input id="heroTitle" class="admin-input" value="${esc(x.hero_title||'AragornStreamingTV')}"></label>
      <label>Descripción<textarea id="heroDescription" class="admin-input" rows="3">${esc(x.hero_description||'')}</textarea></label>
      <label>Slogan<textarea id="slogan" class="admin-input" rows="2">${esc(x.slogan||'Tu mundo de streaming, en un solo lugar')}</textarea></label>
      <label>Imagen principal<input id="heroImage" class="admin-input" value="${esc(x.hero_image||'')}"></label>
      <label>Logo superior<input id="brandImage" class="admin-input" value="${esc(x.brand_image||'')}"></label>
      <label>Logo lateral<input id="logoImage" class="admin-input" value="${esc(x.logo_image||'')}"></label>
      <button class="admin-btn admin-primary" id="saveSite">Guardar cambios</button>`;
    $('saveSite').onclick=async()=>{
      const payload={id:1,site_name:clean($('siteName').value),hero_title:clean($('heroTitle').value),hero_description:clean($('heroDescription').value),slogan:clean($('slogan').value),hero_image:clean($('heroImage').value),brand_image:clean($('brandImage').value),logo_image:clean($('logoImage').value)};
      const {error}=await sb.from('site_settings').upsert(payload,{onConflict:'id'});
      if(error){alert('No se pudo guardar: '+error.message);return} toast('Página actualizada ✓');
    };
  }

  async function uploadContentImage(file, contentId){
    if(!file) return null;
    if(!file.type.startsWith('image/')) throw new Error('El archivo debe ser una imagen.');
    if(file.size > 10*1024*1024) throw new Error('La imagen supera 10 MB.');
    const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
    const path=`content/${contentId}/${Date.now()}-${safe}`;
    const up=await sb.storage.from('images').upload(path,file,{upsert:false,contentType:file.type,cacheControl:'3600'});
    if(up.error) throw up.error;
    return sb.storage.from('images').getPublicUrl(path).data.publicUrl;
  }

  async function renderContent(){
    const body=$('adminBody');
    const {data,error}=await sb.from('content').select('*').order('created_at');
    if(error){body.innerHTML='<p>No se pudo cargar el contenido.</p>';return;}
    const editing=(data||[]).find(x=>x.id===editingContentId);
    body.innerHTML=`<h3>${editingContentId?'Editar contenido':'Agregar contenido'}</h3>
      <input id="ctitle" class="admin-input" placeholder="Título">
      <select id="ctype" class="admin-input"><option>Series</option><option>Películas</option><option>Anime</option><option>Videojuegos</option><option>Deportes</option><option>Infantil</option></select>
      <label class="admin-label">Imagen de portada del anime/contenido
        <input id="cimage" class="admin-input" type="file" accept="image/png,image/jpeg,image/webp,image/gif">
      </label>
      <div id="coverPreview" class="cover-preview"></div>
      <input id="ccover" class="admin-input" placeholder="O pegá una URL de portada">
      <textarea id="cdesc" class="admin-input" rows="3" placeholder="Descripción"></textarea>
      <div class="admin-actions">
        <button class="admin-btn admin-primary" id="saveContent">${editingContentId?'Guardar edición':'Crear contenido'}</button>
        <button class="admin-btn admin-secondary" id="cancelEdit" style="display:${editingContentId?'inline-block':'none'}">Cancelar</button>
      </div>
      <hr><h3>Contenido publicado</h3><div id="contentList"></div>`;
    const list=$('contentList');
    const preview=$('coverPreview');
    const showPreview=url=>{preview.innerHTML=url?`<img src="${esc(url)}" alt="Vista previa"><small>Vista previa de la portada actual</small>`:'<small>Seleccioná una imagen para ver la vista previa.</small>';};
    (data||[]).forEach(item=>{
      const row=document.createElement('div');row.className='admin-row';
      const thumb=item.cover_url?`<img class="admin-thumb" src="${esc(item.cover_url)}" alt="">`:'<div class="admin-thumb placeholder">Sin imagen</div>';
      row.innerHTML=`<div class="admin-content-meta">${thumb}<div><strong>${esc(item.title)}</strong><small>${esc(item.type)}</small></div></div><div class="admin-actions"><button data-edit="${item.id}" class="admin-btn admin-secondary">Editar imagen / datos</button><button data-del="${item.id}" class="admin-btn danger">Eliminar</button></div>`;
      list.appendChild(row);
    });
    if(editing){
      $('ctitle').value=editing.title||'';
      $('ctype').value=editing.type||'Series';
      $('ccover').value=editing.cover_url||'';
      $('cdesc').value=editing.description||'';
      showPreview(editing.cover_url||'');
    }
    $('ccover').addEventListener('input',()=>showPreview(clean($('ccover').value)));
    $('cimage').addEventListener('change',()=>{
      const f=$('cimage').files[0];
      if(f) showPreview(URL.createObjectURL(f));
    });
    $('saveContent').onclick=async()=>{
      const payload={title:clean($('ctitle').value),type:$('ctype').value,cover_url:clean($('ccover').value),description:clean($('cdesc').value)};
      const imageFile=$('cimage').files[0];
      if(!payload.title)return alert('Escribí un título.');
      try{
        if(editingContentId && imageFile){
          payload.cover_url=await uploadContentImage(imageFile,editingContentId);
        }
        if(!editingContentId && imageFile){
          const created=await sb.from('content').insert(payload).select('id').single();
          if(created.error) throw created.error;
          payload.cover_url=await uploadContentImage(imageFile,created.data.id);
          const updated=await sb.from('content').update({cover_url:payload.cover_url}).eq('id',created.data.id);
          if(updated.error) throw updated.error;
        } else {
          const result=editingContentId?await sb.from('content').update(payload).eq('id',editingContentId):await sb.from('content').insert(payload);
          if(result.error) throw result.error;
        }
        editingContentId=null; toast('Contenido e imagen guardados ✓'); renderContent();
      }catch(e){alert('No se pudo guardar: '+(e.message||e));}
    };
    $('cancelEdit').onclick=()=>{editingContentId=null;renderContent()};
    list.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{editingContentId=Number(b.dataset.edit);renderContent()});
    list.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(!confirm('¿Eliminar este contenido y sus capítulos?'))return;const id=Number(b.dataset.del);await sb.from('episodes').delete().eq('content_id',id);const r=await sb.from('content').delete().eq('id',id);if(r.error){alert(r.error.message);return}toast('Contenido eliminado');renderContent();});
  }

  async function renderEpisodes(){
    const body=$('adminBody');
    const {data:content}=await sb.from('content').select('id,title').order('title');
    const {data:eps,error}=await sb.from('episodes').select('*').order('content_title').order('season_no').order('episode_no');
    if(error){body.innerHTML='<p>No se pudieron cargar los capítulos.</p>';return;}
    body.innerHTML=`<h3>Agregar capítulo</h3>
      <select id="eserie" class="admin-input"><option value="">Elegí una serie</option>${(content||[]).map(x=>`<option value="${x.id}" data-title="${esc(x.title)}">${esc(x.title)}</option>`).join('')}</select>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><input id="eseason" type="number" min="1" value="1" class="admin-input"><input id="enum" type="number" min="1" class="admin-input" placeholder="Capítulo"></div>
      <input id="etitle" class="admin-input" placeholder="Título del capítulo">
      <input id="elink" class="admin-input" placeholder="URL HTTPS directa del video (opcional)">
      <label class="admin-input">O subir video<input id="efile" type="file" accept="video/mp4,video/webm" style="margin-top:8px"></label>
      <button class="admin-btn admin-primary" id="saveEpisode">Guardar capítulo</button>
      <hr><h3>Capítulos publicados</h3><div id="episodeList"></div>`;
    const list=$('episodeList');
    (eps||[]).forEach(ep=>{const row=document.createElement('div');row.className='admin-row';row.innerHTML=`<div><strong>${esc(ep.content_title)}</strong><small>T${ep.season_no} · E${ep.episode_no} · ${esc(ep.title||'Sin título')}</small></div><button class="admin-btn danger" data-del="${ep.id}">Eliminar</button>`;list.appendChild(row);});
    $('saveEpisode').onclick=async()=>{
      const select=$('eserie'), id=Number(select.value), opt=select.selectedOptions[0], contentTitle=opt?.dataset.title;
      const season=Number($('eseason').value)||1, episode=Number($('enum').value), title=clean($('etitle').value), link=clean($('elink').value), file=$('efile').files[0];
      if(!id||!episode||(!link&&!file))return alert('Elegí contenido, capítulo y un link o archivo.');
      let videoUrl=link;
      if(file){
        if(file.size>2*1024*1024*1024)return alert('El archivo supera 2 GB.');
        const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
        const path=`${id}/${Date.now()}-${safe}`;
        const up=await sb.storage.from('videos').upload(path,file,{upsert:false,contentType:file.type||'video/mp4'});
        if(up.error){alert('No se pudo subir el video: '+up.error.message);return}
        videoUrl=sb.storage.from('videos').getPublicUrl(path).data.publicUrl;
      }
      const payload={content_id:id,content_title:contentTitle,season_no:season,episode_no:episode,title,video_url:videoUrl};
      const r=await sb.from('episodes').upsert(payload,{onConflict:'content_id,season_no,episode_no'});
      if(r.error){alert('No se pudo guardar: '+r.error.message);return} toast('Capítulo guardado ✓');renderEpisodes();
    };
    list.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(!confirm('¿Eliminar capítulo?'))return;const r=await sb.from('episodes').delete().eq('id',Number(b.dataset.del));if(r.error){alert(r.error.message);return}toast('Capítulo eliminado');renderEpisodes();});
  }

  boot();
})();
