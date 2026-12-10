/* ==========================================================
   admin.js — PANEL DE ADMINISTRACIÓN
   ========================================================== */
(function () {
  'use strict';
  const AS = window.AS;
  const state = AS.state;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LIMIT_IMG = (AS.cfg.MAX_IMAGE_MB || 10) * 1024 * 1024;
  const LIMIT_VID = (AS.cfg.MAX_VIDEO_MB || 500) * 1024 * 1024;
  const TYPES = ['Películas', 'Series', 'Anime', 'Videojuegos', 'Deportes', 'Infantil', 'Tendencias'];

  let tab = 'content';

  /* ---------------- TOAST / ALERT ---------------- */
  let tT;
  function toast(msg, kind) {
    const el = $('#adminToast');
    el.textContent = msg;
    el.style.background = kind === 'error' ? '#6b2020' : kind === 'ok' ? '#1d5c3a' : '#701bd4';
    el.style.display = 'block';
    clearTimeout(tT);
    tT = setTimeout(() => { el.style.display = 'none'; }, 3200);
  }
  function mb(bytes) { return (bytes / 1024 / 1024).toFixed(1) + ' MB'; }

  /* ---------------- LOGIN ---------------- */
  async function boot() {
    if (!AS.sb) {
      const c = AS.cfg || {};
      const urlOk = c.SUPABASE_URL && !/TU-PROYECTO/i.test(c.SUPABASE_URL);
      const keyOk = c.SUPABASE_ANON_KEY && !/^TU-/.test(c.SUPABASE_ANON_KEY);
      const falta = !urlOk && !keyOk ? 'la <strong>Project URL</strong> y la <strong>clave publicable</strong>'
        : !urlOk ? 'la <strong>Project URL</strong> (la clave ya está cargada)'
        : 'la <strong>clave publicable</strong>';
      $('#loginBox').innerHTML = `<div style="font-size:40px">⚠️</div>
        <h1>Falta configurar Supabase</h1>
        <p>Abrí <code>js/supabase-config.js</code> y pegá ${falta}.</p>
        <p style="font-size:12.5px;color:#8b7fa0">La Project URL la encontrás en Supabase → Project Settings → Data API. Tiene la forma <code>https://xxxxxxxx.supabase.co</code>.</p>
        <p style="font-size:13px">Después ejecutá <code>sql/00_todo_en_uno.sql</code> en el SQL Editor de Supabase y agregá tu usuario a <code>admin_users</code>.</p>
        <a class="admin-btn admin-primary" style="display:inline-block;text-decoration:none;margin-top:8px" href="index.html">← Volver al sitio</a>`;
      return;
    }
    await AS.refreshUser();
    if (state.user && state.isAdmin) return showPanel();
    if (state.user && !state.isAdmin) {
      $('#loginError').textContent = 'Tu cuenta no está habilitada como administradora.';
    }
    bindLogin();
    // sesión existente de admin
    if (state.user && state.isAdmin) showPanel();
  }

  function bindLogin() {
    const go = async () => {
      const email = $('#adminUser').value.trim();
      const pass = $('#adminPass').value;
      const err = $('#loginError');
      err.style.color = '#ff9b9b';
      err.textContent = '';
      if (!email || !pass) { err.textContent = 'Completá correo y contraseña.'; return; }
      $('#loginBtn').disabled = true;
      $('#loginBtn').textContent = 'Entrando…';
      try {
        await AS.auth.signIn(email, pass);
        if (!state.isAdmin) {
          err.textContent = 'Esa cuenta no está en la lista de administradores (admin_users).';
          await AS.auth.signOut();
        } else {
          showPanel();
        }
      } catch (e) {
        err.textContent = e.message.includes('Invalid login') ? 'Correo o contraseña incorrectos.' : e.message;
      } finally {
        $('#loginBtn').disabled = false;
        $('#loginBtn').textContent = 'Entrar';
      }
    };
    $('#loginBtn').onclick = go;
    $('#adminPass').onkeydown = (e) => { if (e.key === 'Enter') go(); };
  }

  async function showPanel() {
    $('#loginBox').style.display = 'none';
    $('#adminPanel').style.display = 'block';
    $('#adminEmail').textContent = state.user.email;
    $('#logoutBtn').onclick = async () => { await AS.auth.signOut(); location.reload(); };
    document.querySelectorAll('.admin-tab').forEach(b => {
      b.onclick = () => {
        tab = b.dataset.tab;
        document.querySelectorAll('.admin-tab').forEach(x => x.classList.toggle('active', x === b));
        renderTab();
      };
    });
    await Promise.all([AS.loadSettings(), AS.loadContent()]);
    renderTab();
  }

  function renderTab() {
    const body = $('#adminBody');
    if (tab === 'site') return renderSite(body);
    if (tab === 'content') return renderContent(body);
    if (tab === 'episodes') return renderEpisodes(body);
  }

  /* ==========================================================
     PESTAÑA: PÁGINA
     ========================================================== */
  function renderSite(body) {
    const s = state.settings;
    body.innerHTML = `
      <div class="note">Estos datos se muestran en la página pública (título, descripción, slogan, logos e imagen principal).</div>
      <label class="field"><span>Nombre del sitio</span><input id="s_name" type="text" value="${esc(s.site_name)}"></label>
      <label class="field"><span>Título del hero</span><input id="s_hero" type="text" value="${esc(s.hero_title)}"></label>
      <label class="field"><span>Descripción del hero</span><textarea id="s_desc">${esc(s.hero_description)}</textarea></label>
      <label class="field"><span>Slogan lateral</span><input id="s_slogan" type="text" value="${esc(s.slogan)}"></label>
      <div class="row-2">
        <label class="field"><span>Imagen principal (hero)</span><input id="s_heroimg" type="file" accept="image/*">
          <span class="hint">${s.hero_image ? 'Actual: ' + esc(s.hero_image.slice(0, 60)) : 'Sin imagen'}</span></label>
        <label class="field"><span>Logo lateral</span><input id="s_logo" type="file" accept="image/*">
          <span class="hint">${s.logo_image ? 'Actual: ' + esc(s.logo_image.slice(0, 60)) : 'Sin imagen'}</span></label>
      </div>
      <button class="admin-btn admin-primary" id="saveSite">Guardar cambios</button>
    `;
    $('#saveSite').onclick = async () => {
      const btn = $('#saveSite');
      btn.disabled = true; btn.textContent = 'Guardando…';
      try {
        const patch = {
          site_name: $('#s_name').value.trim() || 'AragornStreamingTV',
          hero_title: $('#s_hero').value.trim(),
          hero_description: $('#s_desc').value.trim(),
          slogan: $('#s_slogan').value.trim()
        };
        const heroFile = $('#s_heroimg').files[0];
        const logoFile = $('#s_logo').files[0];
        if (heroFile) {
          if (heroFile.size > LIMIT_IMG) throw new Error('La imagen supera ' + AS.cfg.MAX_IMAGE_MB + ' MB');
          btn.textContent = 'Subiendo imagen…';
          patch.hero_image = await AS.uploadFile(AS.cfg.BUCKET_IMAGES, heroFile);
        }
        if (logoFile) {
          if (logoFile.size > LIMIT_IMG) throw new Error('El logo supera ' + AS.cfg.MAX_IMAGE_MB + ' MB');
          btn.textContent = 'Subiendo logo…';
          patch.logo_image = await AS.uploadFile(AS.cfg.BUCKET_IMAGES, logoFile);
        }
        await AS.admin.saveSettings(patch);
        toast('Ajustes guardados', 'ok');
        await AS.loadSettings();
        renderTab();
      } catch (e) {
        toast('Error: ' + e.message, 'error');
        btn.disabled = false; btn.textContent = 'Guardar cambios';
      }
    };
  }

  /* ==========================================================
     PESTAÑA: CONTENIDO
     ========================================================== */
  function renderContent(body) {
    const list = [...state.content].sort((a, b) => a.title.localeCompare(b.title));
    body.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">
        <button class="admin-btn admin-primary" id="newContent">＋ Nuevo contenido</button>
        <button class="admin-btn admin-secondary" id="reloadContent">↻ Recargar</button>
        <input id="filterContent" class="admin-input" style="max-width:220px;margin:0" placeholder="Filtrar por título…">
      </div>
      <div id="contentList">
        ${list.length ? list.map(c => `
          <div class="admin-row" data-title="${esc(c.title.toLowerCase())}">
            <div style="display:flex;gap:12px;align-items:center;min-width:0">
              <img src="${esc(c.cover_url || '')}" alt="" style="width:44px;height:62px;object-fit:cover;border-radius:7px;background:#221a30;flex:0 0 auto" onerror="this.style.visibility='hidden'">
              <div style="min-width:0">
                <strong>${esc(c.title)}</strong>
                <small>${esc(c.type)}${c.year ? ' · ' + c.year : ''} · ${state.episodes.filter(e => e.content_id === c.id).length} capítulos${c.featured ? ' · ⭐ destacado' : ''}</small>
              </div>
            </div>
            <div class="admin-actions">
              <button class="admin-btn admin-secondary" data-edit="${c.id}">Editar</button>
              <button class="admin-btn admin-secondary" data-eps="${c.id}">Capítulos</button>
              <button class="admin-btn danger" data-del="${c.id}">Eliminar</button>
            </div>
          </div>`).join('')
        : '<div class="note">Todavía no hay contenido. Pulsá “Nuevo contenido”.</div>'}
      </div>
    `;
    $('#newContent').onclick = () => contentForm(null);
    $('#reloadContent').onclick = async () => { await AS.loadContent(); renderTab(); toast('Contenido recargado'); };
    $('#filterContent').oninput = (e) => {
      const q = e.target.value.toLowerCase();
      document.querySelectorAll('#contentList .admin-row').forEach(r => {
        r.style.display = r.dataset.title.includes(q) ? '' : 'none';
      });
    };
    $('#contentList').onclick = async (e) => {
      const edit = e.target.closest('[data-edit]');
      const del = e.target.closest('[data-del]');
      const eps = e.target.closest('[data-eps]');
      if (edit) contentForm(state.content.find(c => String(c.id) === edit.dataset.edit));
      if (eps) { tab = 'episodes'; document.querySelectorAll('.admin-tab').forEach(x => x.classList.toggle('active', x.dataset.tab === 'episodes')); editEpisodes(Number(eps.dataset.eps)); }
      if (del) {
        const c = state.content.find(x => String(x.id) === del.dataset.del);
        if (!confirm(`¿Eliminar "${c.title}" y TODOS sus capítulos? Esta acción no se puede deshacer.`)) return;
        try {
          await AS.admin.deleteContent(c.id);
          await AS.loadContent();
          renderTab();
          toast('Contenido eliminado', 'ok');
        } catch (err) { toast('Error: ' + err.message, 'error'); }
      }
    };
  }

  function contentForm(item) {
    const isEdit = !!item;
    const body = $('#adminBody');
    body.innerHTML = `
      <button class="admin-btn admin-secondary" id="backBtn" style="margin-bottom:16px">← Volver</button>
      <h2 style="font-size:18px;margin:0 0 4px">${isEdit ? 'Editar contenido' : 'Nuevo contenido'}</h2>
      <label class="field"><span>Título *</span><input id="c_title" type="text" value="${esc(item?.title || '')}" placeholder="Ej: Solo Leveling"></label>
      <div class="row-2">
        <label class="field"><span>Categoría *</span>
          <select id="c_type">${TYPES.map(t => `<option ${item && item.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="field"><span>Año</span><input id="c_year" type="number" min="1900" max="2100" value="${esc(item?.year || '')}"></label>
      </div>
      <label class="field"><span>Descripción</span><textarea id="c_desc" placeholder="Sinopsis breve…">${esc(item?.description || '')}</textarea></label>
      <label class="field"><span>Destacado en el hero</span>
        <select id="c_feat"><option value="no" ${item && item.featured ? '' : 'selected'}>No</option><option value="si" ${item && item.featured ? 'selected' : ''}>Sí</option></select></label>
      <label class="field"><span>Portada (imagen)</span><input id="c_cover" type="file" accept="image/*">
        <span class="hint">JPG, PNG, WEBP o GIF hasta ${AS.cfg.MAX_IMAGE_MB} MB.</span></label>
      <label class="field"><span>…o pegá una URL de portada</span><input id="c_coverurl" type="url" value="${esc(item?.cover_url || '')}" placeholder="https://…"></label>
      <div id="coverPreview" style="margin-top:8px">${item && item.cover_url ? `<img src="${esc(item.cover_url)}" style="width:90px;border-radius:8px">` : ''}</div>
      <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">
        <button class="admin-btn admin-primary" id="saveContentBtn">${isEdit ? 'Guardar cambios' : 'Crear contenido'}</button>
        <button class="admin-btn admin-secondary" id="cancelBtn">Cancelar</button>
      </div>
      <p class="err" id="c_err"></p>
    `;
    $('#backBtn').onclick = $('#cancelBtn').onclick = renderTab;
    $('#saveContentBtn').onclick = async () => {
      const btn = $('#saveContentBtn');
      const err = $('#c_err');
      err.textContent = '';
      const title = $('#c_title').value.trim();
      if (!title) { err.textContent = 'El título es obligatorio.'; return; }
      btn.disabled = true; btn.textContent = 'Guardando…';
      try {
        let cover = $('#c_coverurl').value.trim() || (item ? item.cover_url : null);
        const file = $('#c_cover').files[0];
        if (file) {
          if (file.size > LIMIT_IMG) throw new Error('La imagen supera ' + AS.cfg.MAX_IMAGE_MB + ' MB');
          btn.textContent = 'Subiendo portada…';
          cover = await AS.uploadFile(AS.cfg.BUCKET_IMAGES, file);
        }
        await AS.admin.saveContent({
          id: item?.id, title, type: $('#c_type').value,
          year: $('#c_year').value || null, description: $('#c_desc').value.trim(),
          featured: $('#c_feat').value === 'si', cover_url: cover
        });
        await AS.loadContent();
        toast(isEdit ? 'Contenido actualizado' : 'Contenido creado', 'ok');
        renderTab();
      } catch (e) {
        err.textContent = /duplicate/i.test(e.message) ? 'Ya existe un contenido con ese título.' : e.message;
        btn.disabled = false; btn.textContent = isEdit ? 'Guardar cambios' : 'Crear contenido';
      }
    };
  }

  /* ==========================================================
     PESTAÑA: CAPÍTULOS
     ========================================================== */
  function renderEpisodes(body) {
    editEpisodes(null);
  }

  function editEpisodes(contentId) {
    const body = $('#adminBody');
    const contentOpts = state.content.map(c => `<option value="${c.id}" ${contentId && String(c.id) === String(contentId) ? 'selected' : ''}>${esc(c.title)}</option>`).join('');
    if (!state.content.length) {
      body.innerHTML = `<div class="note">Primero creá algún contenido en la pestaña <strong>Contenido</strong>.</div>`;
      return;
    }
    body.innerHTML = `
      <div class="note">Elegí un contenido para ver y administrar sus capítulos. Podés subir un archivo MP4/WebM o pegar una URL.</div>
      <label class="field"><span>Contenido</span><select id="ep_content">${contentOpts}</select></label>
      <button class="admin-btn admin-primary" id="newEp" style="margin-bottom:16px">＋ Nuevo capítulo</button>
      <div id="epList"></div>
    `;
    const sel = $('#ep_content');
    const paint = () => {
      const cid = Number(sel.value);
      const eps = state.episodes.filter(e => e.content_id === cid)
        .sort((a, b) => a.season_no - b.season_no || a.episode_no - b.episode_no);
      $('#epList').innerHTML = eps.length ? eps.map(e => `
        <div class="admin-row">
          <div style="min-width:0">
            <strong>T${e.season_no} E${e.episode_no} — ${esc(e.title || 'Sin título')}</strong>
            <small>${e.video_url ? (e.video_url.startsWith('http') ? esc(e.video_url.slice(0, 58)) + '…' : esc(e.video_url)) : '⚠ sin video'}${e.duration_seconds ? ' · ' + Math.round(e.duration_seconds / 60) + ' min' : ''}</small>
          </div>
          <div class="admin-actions">
            <button class="admin-btn admin-secondary" data-eedit="${e.id}">Editar</button>
            <button class="admin-btn danger" data-edel="${e.id}">Eliminar</button>
          </div>
        </div>`).join('') : '<div class="note">Este contenido todavía no tiene capítulos.</div>';
    };
    paint();
    sel.onchange = paint;
    $('#newEp').onclick = () => episodeForm(Number(sel.value), null);
    $('#epList').onclick = async (e) => {
      const ed = e.target.closest('[data-eedit]');
      const dl = e.target.closest('[data-edel]');
      if (ed) episodeForm(Number(sel.value), state.episodes.find(x => String(x.id) === ed.dataset.eedit));
      if (dl) {
        const ep = state.episodes.find(x => String(x.id) === dl.dataset.edel);
        if (!confirm(`¿Eliminar el capítulo T${ep.season_no} E${ep.episode_no}?`)) return;
        try { await AS.admin.deleteEpisode(ep.id); await AS.loadContent(); paint(); toast('Capítulo eliminado', 'ok'); }
        catch (err) { toast('Error: ' + err.message, 'error'); }
      }
    };
  }

  function episodeForm(contentId, ep) {
    const isEdit = !!ep;
    const c = state.content.find(x => String(x.id) === String(contentId));
    if (!c) return toast('Elegí un contenido', 'error');
    const body = $('#adminBody');
    const nextNo = Math.max(0, ...state.episodes.filter(e => e.content_id === contentId).map(e => e.episode_no)) + 1;
    body.innerHTML = `
      <button class="admin-btn admin-secondary" id="backBtn" style="margin-bottom:16px">← Volver</button>
      <h2 style="font-size:18px;margin:0 0 4px">${isEdit ? 'Editar capítulo' : 'Nuevo capítulo'} · ${esc(c.title)}</h2>
      <div class="row-2">
        <label class="field"><span>Temporada</span><input id="e_season" type="number" min="1" value="${esc(ep?.season_no || 1)}"></label>
        <label class="field"><span>Número de capítulo *</span><input id="e_no" type="number" min="1" value="${esc(ep?.episode_no || nextNo)}"></label>
      </div>
      <label class="field"><span>Título del capítulo</span><input id="e_title" type="text" value="${esc(ep?.title || '')}" placeholder="Ej: El despertar"></label>
      <label class="field"><span>Subir video (MP4 / WebM)</span><input id="e_file" type="file" accept="video/mp4,video/webm,video/ogg">
        <span class="hint">Máximo ${AS.cfg.MAX_VIDEO_MB} MB. Subidas grandes pueden tardar según tu conexión.</span></label>
      <div id="upProg" style="display:none;margin:8px 0">
        <div style="height:6px;background:#2a2038;border-radius:4px;overflow:hidden"><div id="upBar" style="height:100%;width:0;background:linear-gradient(90deg,#701bd4,#c77dff);transition:width .3s"></div></div>
        <small class="hint" id="upTxt"></small>
      </div>
      <label class="field"><span>…o pegá una URL de video</span><input id="e_url" type="url" value="${esc(ep?.video_url || '')}" placeholder="https://…/video.mp4">
        <span class="hint">Sirve para MP4 directo, o plataformas que permitan embed en &lt;video&gt;.</span></label>
      <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">
        <button class="admin-btn admin-primary" id="saveEp">${isEdit ? 'Guardar capítulo' : 'Crear capítulo'}</button>
        <button class="admin-btn admin-secondary" id="cancelBtn">Cancelar</button>
      </div>
      <p class="err" id="e_err"></p>
    `;
    $('#backBtn').onclick = $('#cancelBtn').onclick = () => editEpisodes(contentId);
    $('#saveEp').onclick = async () => {
      const btn = $('#saveEp');
      const err = $('#e_err');
      err.textContent = '';
      const epNo = Number($('#e_no').value);
      if (!epNo || epNo < 1) { err.textContent = 'Indicá un número de capítulo válido.'; return; }
      btn.disabled = true; btn.textContent = 'Guardando…';
      try {
        let url = $('#e_url').value.trim() || (ep ? ep.video_url : null);
        const file = $('#e_file').files[0];
        if (file) {
          if (file.size > LIMIT_VID) throw new Error('El video supera ' + AS.cfg.MAX_VIDEO_MB + ' MB');
          $('#upProg').style.display = 'block';
          $('#upTxt').textContent = `Subiendo ${mb(file.size)}…`;
          $('#upBar').style.width = '35%';
          url = await AS.uploadFile(AS.cfg.BUCKET_VIDEOS, file);
          $('#upBar').style.width = '100%';
          $('#upTxt').textContent = 'Video subido ✓';
        }
        await AS.admin.saveEpisode({
          id: ep?.id, content_id: contentId, content_title: c.title,
          season_no: Number($('#e_season').value) || 1, episode_no: epNo,
          title: $('#e_title').value.trim(), video_url: url
        });
        await AS.loadContent();
        toast(isEdit ? 'Capítulo actualizado' : 'Capítulo creado', 'ok');
        editEpisodes(contentId);
      } catch (e) {
        err.textContent = /duplicate/i.test(e.message)
          ? 'Ya existe un capítulo con esa temporada y número.'
          : /bucket|policy|row-level/i.test(e.message)
            ? 'Error de permisos en Storage. Verificá que ejecutaste el SQL completo y que tu cuenta es admin.'
            : e.message;
        btn.disabled = false; btn.textContent = isEdit ? 'Guardar capítulo' : 'Crear capítulo';
      }
    };
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
