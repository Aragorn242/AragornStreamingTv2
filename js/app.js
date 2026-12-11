/* ==========================================================
   app.js — INTERFAZ PÚBLICA
   ========================================================== */
(function () {
  'use strict';
  const AS = window.AS;
  const state = AS.state;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const TYPES = ['Películas', 'Series', 'Anime', 'Videojuegos', 'Deportes', 'Infantil', 'Tendencias'];
  const TYPE_ICON = { 'Películas': '◉', 'Series': '▣', 'Anime': '▣', 'Videojuegos': '♧', 'Deportes': '🏆', 'Infantil': '●', 'Tendencias': '🔥' };

  let activeFilter = 'all';
  let currentDetail = null;
  let currentSeason = 1;
  let playingEp = null;
  let saveTimer = null;

  const PLACEHOLDER =
    'data:image/svg+xml;utf8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d1430"/><stop offset="1" stop-color="#0c0813"/></linearGradient></defs><rect width="400" height="600" fill="url(#g)"/><circle cx="200" cy="270" r="54" fill="#2b1c40"/><path d="M182 244l44 26-44 26z" fill="#9d4edd"/><text x="200" y="360" font-family="Arial" font-size="17" fill="#6f6480" text-anchor="middle">Sin portada</text></svg>'
    );

  /* ---------------- TOAST ---------------- */
  let toastT;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('show'), 2600);
  }

  /* ---------------- NAVEGACIÓN ---------------- */
  function showView(name) {
    ['home', 'search', 'library', 'config'].forEach(v => {
      const el = $('#view-' + v);
      if (el) el.hidden = v !== name;
    });
    $$('[data-nav]').forEach(b => b.classList.toggle('active', b.dataset.nav === name));
    if (name === 'library') renderLibrary();
    if (name === 'config') renderConfig();
    if (name === 'search') setTimeout(() => { const i = $('#searchInput'); if (i) i.focus(); }, 60);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------------- TARJETAS ---------------- */
  function cardHTML(item) {
    const prog = AS.progressFor(item.id);
    const inList = state.watchlist.includes(item.id);
    const isNew = item.created_at && (Date.now() - new Date(item.created_at)) < 1000 * 60 * 60 * 24 * 21;
    const pct = prog && prog.duration_seconds ? Math.min(100, Math.round(prog.position_seconds / prog.duration_seconds * 100)) : 0;
    return `<article class="card" data-id="${item.id}" tabindex="0" aria-label="${esc(item.title)}">
      <img class="cover" loading="lazy" src="${esc(item.cover_url || PLACEHOLDER)}" alt="${esc(item.title)}" onerror="this.src='${PLACEHOLDER}'">
      <div class="tags">
        ${isNew ? '<span class="tag new">Nuevo</span>' : ''}
        <span class="tag">${esc(item.type || '')}</span>
      </div>
      <div class="card-actions">
        <button class="wl ${inList ? 'on' : ''}" data-wl="${item.id}" title="${inList ? 'Quitar de Mi Lista' : 'Agregar a Mi Lista'}">${inList ? '✓' : '＋'}</button>
      </div>
      <div class="play-overlay"><span>▶</span></div>
      ${pct ? `<div class="progress"><i style="width:${pct}%"></i></div>` : ''}
      <div class="card-info"><strong>${esc(item.title)}</strong><small>${esc(item.type || '')}${item.year ? ' · ' + item.year : ''}</small></div>
    </article>`;
  }

  function rowHTML(title, items, opts = {}) {
    if (!items.length && !opts.always) return '';
    const body = items.length
      ? `<div class="grid">${items.map(cardHTML).join('')}</div>`
      : `<div class="empty"><strong>Todavía no hay nada acá</strong>${opts.emptyText || 'Cuando el administrador agregue contenido, va a aparecer en esta sección.'}</div>`;
    return `<section class="row-section">
      <div class="section-head"><h2>${title}</h2>
        ${opts.view ? `<span class="count-pill">${items.length}</span>` : ''}
      </div>${body}</section>`;
  }

  /* ---------------- HOME ---------------- */
  function renderHero() {
    const s = state.settings;
    const siteName = s.site_name || 'AragornStreamingTV';
    const feat = state.content.find(c => c.featured) || state.content[0];

    // Imagen: prioridad -> imagen propia del contenido destacado (backdrop),
    // después la imagen configurada en el panel, y si no hay nada, el banner del sitio.
    const catImg = (feat && (feat.backdrop_url || feat.cover_url)) || null;
    const img = catImg || s.hero_image || 'assets/banner-home.jpg';
    const heroImg = $('#heroImg');
    if (heroImg) {
      heroImg.src = img;
      heroImg.onerror = () => { heroImg.src = 'assets/banner-home.jpg'; };
      const heroEl = heroImg.closest('.hero');
      if (heroEl) heroEl.classList.toggle('has-content-art', !!catImg);
    }

    // Título del hero: solo se muestra cuando hay contenido destacado.
    // Si no hay nada, el banner del sitio ya trae el logo y no duplicamos texto.
    const t = $('#heroTitle');
    if (t) {
      if (feat) {
        t.innerHTML = esc(feat.title);
        t.hidden = false;
      } else {
        t.hidden = true;
      }
    }

    const d = $('#heroDesc');
    if (d) {
      const texto = (feat && feat.description) ? feat.description : (s.hero_description || '');
      d.innerHTML = esc(texto).replace(/¡([^!]+)!/g, '<span class="purple">¡$1!</span>');
    }

    const meta = $('#heroMeta');
    if (meta) {
      meta.innerHTML = feat
        ? [feat.type, feat.year, state.episodes.filter(e => e.content_id === feat.id).length + ' capítulos']
            .filter(x => x && x !== '0 capítulos').map(x => `<span>${esc(x)}</span>`).join('')
        : '';
    }

    const slogan = $('#slogan');
    if (slogan) slogan.innerHTML = esc(s.slogan || '').replace(/\n/g, '<br>');
    document.title = siteName;
    $$('[data-play-featured]').forEach(b => { b.dataset.id = feat ? feat.id : ''; b.disabled = !feat; });
  }

  function renderFilters() {
    const box = $('#filters');
    if (!box) return;
    box.innerHTML = `<button class="filter ${activeFilter === 'all' ? 'active' : ''}" data-f="all">★ Todas</button>` +
      TYPES.map(t => `<button class="filter ${activeFilter === t ? 'active' : ''}" data-f="${t}">${TYPE_ICON[t]} ${t}</button>`).join('');
    box.onclick = (e) => {
      const b = e.target.closest('.filter');
      if (!b) return;
      activeFilter = b.dataset.f;
      renderFilters(); renderRows();
    };
  }

  function renderRows() {
    const box = $('#rows');
    if (!box) return;
    const items = state.content;
    if (!items.length) {
      const ayuda = AS.demo
        ? 'Entrá a <code>/admin.html</code> y agregá tu primer contenido (título, tipo y portada).'
        : 'Entrá a <a href="admin.html">/admin.html</a> y agregá tu primer contenido (título, tipo y portada).<br><span style="font-size:12.5px;color:#8b7fa0">Si el panel dice que falta configurar la base, ejecutá <code>sql/00_todo_en_uno.sql</code> en el SQL Editor de Supabase.</span>';
      box.innerHTML = `<section><div class="empty"><strong>El catálogo está vacío</strong>${ayuda}</div></section>`;
      return;
    }
    let html = '';
    const filtered = activeFilter === 'all' ? items : items.filter(c => c.type === activeFilter);

    // Continuar viendo
    const cont = items.map(c => {
      const p = AS.progressFor(c.id);
      return p ? { c, p } : null;
    }).filter(Boolean).sort((a, b) => new Date(b.p.updated_at) - new Date(a.p.updated_at)).slice(0, 12);

    if (cont.length && activeFilter === 'all') {
      html += `<section><div class="section-head"><h2>▶ Continuar viendo</h2></div>
        <div class="grid">${cont.map(({ c, p }) => {
          const ep = AS.episodeById(p.episode_id);
          const pct = p.duration_seconds ? Math.min(100, Math.round(p.position_seconds / p.duration_seconds * 100)) : 0;
          return `<article class="card" data-id="${c.id}" data-resume="${ep ? ep.id : ''}">
            <img class="cover" loading="lazy" src="${esc(c.cover_url || PLACEHOLDER)}" alt="${esc(c.title)}" onerror="this.src='${PLACEHOLDER}'">
            <div class="tags"><span class="tag">S${ep ? ep.season_no : 1} · E${ep ? ep.episode_no : 1}</span></div>
            <div class="play-overlay"><span>▶</span></div>
            <div class="progress"><i style="width:${pct}%"></i></div>
            <div class="card-info"><strong>${esc(c.title)}</strong><small>${pct}% visto${p.completed ? ' · Terminado' : ''}</small></div>
          </article>`;
        }).join('')}</div></section>`;
    }

    // Mi Lista
    const myList = state.watchlist.map(id => items.find(c => c.id === id)).filter(Boolean);
    if (myList.length && activeFilter === 'all') {
      html += rowHTML('♡ Mi Lista', myList.slice(0, 12));
    }

    // Destacados
    const featured = filtered.filter(c => c.featured);
    if (featured.length) html += rowHTML('⭐ Destacados', featured);

    // Tendencias (más recientes)
    const recent = [...filtered]
      .filter(c => activeFilter !== 'all' || !c.featured)
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
      .slice(0, 12);
    if (recent.length) html += rowHTML('🔥 Tendencias', recent);

    // Por tipo
    TYPES.forEach(t => {
      const list = filtered.filter(c => c.type === t);
      if (list.length && activeFilter === 'all') html += rowHTML(`${TYPE_ICON[t] || '▣'} ${t}`, list);
    });

    // Todos (cuando hay filtro)
    if (activeFilter !== 'all') {
      if (filtered.length) html += rowHTML(`${TYPE_ICON[activeFilter]} ${activeFilter}`, filtered, { view: true });
      else html += `<section><div class="empty"><strong>Sin resultados en ${esc(activeFilter)}</strong>Probá con otra categoría.</div></section>`;
    }

    box.innerHTML = html;
  }

  /* ---------------- MI LISTA ---------------- */
  function renderLibrary() {
    const box = $('#libraryGrid');
    if (!box) return;
    const items = state.watchlist.map(id => state.content.find(c => c.id === id)).filter(Boolean);
    if (!items.length) {
      box.innerHTML = `<div class="empty"><strong>Tu lista está vacía</strong>Pasá el mouse sobre una tarjeta y tocá ＋ para guardar contenido acá.</div>`;
      return;
    }
    box.innerHTML = `<div class="grid">${items.map(cardHTML).join('')}</div>`;
  }

  /* ---------------- CONFIGURACIÓN / PERFIL ---------------- */
  function renderConfig() {
    const box = $('#configBox');
    if (!box) return;
    const u = state.user;
    const p = state.profile;
    box.innerHTML = `
      <div class="dialog" style="position:static;width:100%;max-width:none;box-shadow:none;background:#0f0b17">
        <h2>👤 Perfiles</h2>
        <p>Elegí quién está mirando. Cada perfil tiene su propia Mi Lista y su propio progreso.</p>
        <div class="profiles" id="profileList">${profileCardsHTML()}</div>
        <div class="row-2" style="margin-top:8px">
          <label class="field"><span>Nombre del nuevo perfil</span><input type="text" id="newProfileName" maxlength="20" placeholder="Ej: Ana"></label>
          <label class="field"><span>¿Perfil infantil?</span>
            <select id="newProfileKids"><option value="no">No</option><option value="si">Sí (solo Infantil)</option></select>
          </label>
        </div>
        <button class="primary" id="createProfileBtn">＋ Crear perfil</button>

        <hr style="border:0;border-top:1px solid #2c2237;margin:26px 0">

        <h2>⚙ Cuenta</h2>
        ${u ? `<p>Sesión iniciada como <strong>${esc(u.email)}</strong>${state.isAdmin ? ' · <span style="color:#8ce0b3">Administrador</span>' : ''}</p>
              ${state.isAdmin ? '<p><a href="admin.html">Ir al panel de administración →</a></p>' : ''}
              <button class="secondary" id="logoutBtn">Cerrar sesión</button>`
            : `<p>Iniciá sesión para guardar Mi Lista, tu progreso y tus perfiles en la nube (se sincroniza entre dispositivos).</p>
               <button class="primary" id="openLogin">Iniciar sesión / Crear cuenta</button>`}

        <hr style="border:0;border-top:1px solid #2c2237;margin:26px 0">
        <h2>🔑 Administración</h2>
        <p style="font-size:13px">Si sos el dueño del sitio, entrá al panel para cargar contenido, capítulos y videos.</p>
        <a class="secondary" href="admin.html" style="text-decoration:none;display:inline-flex;align-items:center;gap:8px">Abrir panel de administración →</a>

        <hr style="border:0;border-top:1px solid #2c2237;margin:26px 0">
        <h2>ℹ Acerca de</h2>
        <p style="font-size:13px">${esc(state.settings.site_name)} · ${state.demo ? 'Modo demo (sin Supabase configurado)' : 'Conectado a Supabase'} · v2.0</p>
        <p style="font-size:12px;color:#7c708f">Este sitio no aloja contenido con derechos de terceros. Solo mostrá material propio o con licencia.</p>
      </div>`;
    bindConfig();
  }

  function profileCardsHTML() {
    const list = state.profiles || [];
    return list.map(p => `<div class="profile-card ${p.is_kids ? 'kids' : ''}" data-profile="${p.id}">
        <div class="pf">${esc(p.avatar || p.name.slice(0, 2).toUpperCase())}</div>
        <span>${esc(p.name)}${state.profile && state.profile.id === p.id ? ' ✓' : ''}</span>
      </div>`).join('') +
      `<div class="profile-card add" data-profile="new"><div class="pf">＋</div><span>Nuevo</span></div>`;
  }

  function bindConfig() {
    const box = $('#configBox');
    if (!box) return;
    box.querySelectorAll('[data-profile]').forEach(el => {
      el.onclick = async () => {
        if (el.dataset.profile === 'new') { $('#newProfileName').focus(); return; }
        const p = state.profiles.find(x => String(x.id) === el.dataset.profile);
        if (p) { await AS.setActiveProfile(p); renderConfig(); updateAvatar(); toast('Perfil: ' + p.name); }
      };
    });
    const createBtn = $('#createProfileBtn');
    if (createBtn) createBtn.onclick = async () => {
      const name = ($('#newProfileName').value || '').trim();
      if (!name) return toast('Escribí un nombre');
      try {
        const p = await AS.createProfile(name, $('#newProfileKids').value === 'si');
        await AS.setActiveProfile(p);
        renderConfig(); updateAvatar();
        toast('Perfil creado');
      } catch (e) { toast('Error: ' + e.message); }
    };
    const logout = $('#logoutBtn');
    if (logout) logout.onclick = async () => { await AS.auth.signOut(); location.reload(); };
    const openLogin = $('#openLogin');
    if (openLogin) openLogin.onclick = openAccountModal;
  }

  function updateAvatar() {
    const a = $('#avatar');
    if (!a) return;
    const p = state.profile;
    a.textContent = p ? (p.avatar || p.name.slice(0, 2).toUpperCase()) : 'AS';
    a.title = p ? p.name : 'Cuenta';
  }

  /* ---------------- MODAL DE CUENTA ---------------- */
  function openAccountModal() {
    const m = $('#modal');
    $('#mt').textContent = state.user ? 'Tu cuenta' : 'Iniciar sesión';
    $('#mp').innerHTML = state.user
      ? `Sesión iniciada como <strong>${esc(state.user.email)}</strong>.`
      : 'Ingresá con tu cuenta para sincronizar Mi Lista y el progreso entre dispositivos.';
    const extra = $('#modalExtra');
    extra.innerHTML = state.user ? '' : `
      <label class="field"><span>Correo</span><input type="email" id="authEmail" autocomplete="email"></label>
      <label class="field"><span>Contraseña</span><input type="password" id="authPass" autocomplete="current-password"></label>
      <p class="err" id="authErr"></p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">
        <button class="primary" id="doLogin">Entrar</button>
        <button class="secondary" id="doSignup">Crear cuenta</button>
      </div>
      <p class="hint">Las cuentas nuevas deben ser habilitadas como administradoras manualmente en Supabase para editar contenido.</p>`;
    $('#modalPlay').style.display = 'none';
    m.classList.add('open');
    if (!state.user) {
      $('#doLogin').onclick = async () => {
        try {
          $('#authErr').textContent = '';
          await AS.auth.signIn($('#authEmail').value.trim(), $('#authPass').value);
          closeModal(); location.reload();
        } catch (e) { $('#authErr').textContent = traducirError(e.message); }
      };
      $('#doSignup').onclick = async () => {
        try {
          $('#authErr').textContent = '';
          const r = await AS.auth.signUp($('#authEmail').value.trim(), $('#authPass').value);
          $('#authErr').style.color = '#8ce0b3';
          $('#authErr').textContent = r.session ? 'Cuenta creada. ¡Ya estás dentro!' : 'Cuenta creada. Revisá tu correo para confirmarla.';
          if (r.session) setTimeout(() => location.reload(), 1200);
        } catch (e) { $('#authErr').style.color = '#ff9b9b'; $('#authErr').textContent = traducirError(e.message); }
      };
    }
  }

  function traducirError(msg) {
    const m = String(msg || '');
    if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
    if (/Email not confirmed/i.test(m)) return 'Tenés que confirmar tu correo antes de entrar.';
    if (/User already registered/i.test(m)) return 'Ese correo ya tiene una cuenta.';
    if (/Password should be at least/i.test(m)) return 'La contraseña debe tener al menos 6 caracteres.';
    if (/fetch|network/i.test(m)) return 'No se pudo conectar con el servidor.';
    return m;
  }

  /* ---------------- DETALLE ---------------- */
  async function openDetail(id, resumeEpId) {
    const item = state.content.find(c => String(c.id) === String(id));
    if (!item) return;
    currentDetail = item;
    currentSeason = 1;
    const panel = $('#seriesPanel');
    $('#seriesCover').src = item.cover_url || PLACEHOLDER;
    $('#seriesCover').onerror = function () { this.src = PLACEHOLDER; };
    $('#seriesTitle').textContent = item.title;
    $('#seriesDescription').textContent = item.description || 'Sin descripción disponible.';
    $('#seriesMeta').innerHTML = [item.type, item.year, state.episodes.filter(e => e.content_id === item.id).length + ' capítulos']
      .filter(x => x && x !== '0 capítulos').map(x => `<span>${esc(x)}</span>`).join('');
    const wlBtn = $('#detailList');
    const inList = state.watchlist.includes(item.id);
    wlBtn.innerHTML = inList ? '✓ En Mi Lista' : '＋ Mi Lista';
    wlBtn.classList.toggle('on', inList);
    wlBtn.onclick = async () => {
      const now = await AS.toggleWatchlist(item.id);
      wlBtn.innerHTML = now ? '✓ En Mi Lista' : '＋ Mi Lista';
      wlBtn.classList.toggle('on', now);
      toast(now ? 'Agregado a Mi Lista' : 'Quitado de Mi Lista');
      renderRows(); renderLibrary();
    };
    const playBtn = $('#detailPlay');
    const eps = state.episodes.filter(e => e.content_id === item.id).sort((a, b) => a.season_no - b.season_no || a.episode_no - b.episode_no);
    playBtn.disabled = !eps.length;
    playBtn.onclick = () => eps.length && openPlayer(eps[0]);
    if (eps.length) {
      const p = AS.progressFor(item.id);
      const target = resumeEpId ? eps.find(e => String(e.id) === String(resumeEpId)) : (p ? eps.find(e => e.id === p.episode_id) : null);
      if (target) currentSeason = target.season_no;
      playBtn.innerHTML = target ? '▶ Continuar' : '▶ Reproducir';
      if (target) playBtn.onclick = () => openPlayer(target);
    }
    renderSeasons(eps);
    renderComments(item.id);
    panel.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function renderSeasons(eps) {
    const tabs = $('#seasonTabs');
    const list = $('#episodes');
    const seasons = [...new Set(eps.map(e => e.season_no))].sort((a, b) => a - b);
    if (!seasons.length) {
      tabs.innerHTML = '';
      list.innerHTML = `<div class="empty"><strong>Sin capítulos cargados</strong>El administrador todavía no subió videos para este contenido.</div>`;
      return;
    }
    if (!seasons.includes(currentSeason)) currentSeason = seasons[0];
    tabs.innerHTML = seasons.map(s => `<button class="season-tab ${s === currentSeason ? 'active' : ''}" data-season="${s}">Temporada ${s}</button>`).join('');
    tabs.onclick = (e) => {
      const b = e.target.closest('[data-season]');
      if (!b) return;
      currentSeason = Number(b.dataset.season);
      renderSeasons(eps);
    };
    const listEps = eps.filter(e => e.season_no === currentSeason);
    list.innerHTML = listEps.map(ep => {
      const p = state.progress.find(r => r.episode_id === ep.id);
      const pct = p && p.duration_seconds ? Math.min(100, Math.round(p.position_seconds / p.duration_seconds * 100)) : 0;
      return `<button class="episode" data-ep="${ep.id}">
        <span class="num">${ep.episode_no}</span>
        <span class="ep-body">
          <strong>${esc(ep.title || 'Capítulo ' + ep.episode_no)}</strong>
          <small>${ep.duration_seconds ? fmtDur(ep.duration_seconds) : 'Duración no informada'}${pct ? ' · ' + pct + '% visto' : ''}${!ep.video_url ? ' · sin video' : ''}</small>
          ${pct ? `<span class="ep-progress"><i style="width:${pct}%"></i></span>` : ''}
        </span>
        <span class="ep-play">▶</span>
      </button>`;
    }).join('');
    list.onclick = (e) => {
      const b = e.target.closest('[data-ep]');
      if (!b) return;
      const ep = AS.episodeById(Number(b.dataset.ep));
      if (ep) openPlayer(ep);
    };
  }

  function fmtDur(sec) {
    const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    return h ? `${h}h ${m}m` : `${m}m`;
  }

  async function renderComments(contentId) {
    const box = $('#commentsBox');
    const listEl = $('#commentsList');
    if (!box || !listEl) return;
    box.hidden = false;
    listEl.innerHTML = '<p class="hint">Cargando comentarios…</p>';
    const rows = await AS.listComments(contentId);
    listEl.innerHTML = rows.length ? rows.map(c => `
      <div class="comment" data-cid="${c.id}">
        <div class="cav">${esc((c.author_name || 'U').slice(0, 2).toUpperCase())}</div>
        <div class="cbody"><b>${esc(c.author_name || 'Usuario')}</b><time>${timeAgo(c.created_at)}</time>
          <p>${esc(c.body)}</p></div>
        <button class="cdel" data-del="${c.id}" title="Borrar">✕</button>
      </div>`).join('') : '<p class="hint">Todavía no hay comentarios. ¡Sé el primero!</p>';

    listEl.onclick = async (e) => {
      const b = e.target.closest('[data-del]');
      if (!b) return;
      if (!confirm('¿Borrar este comentario?')) return;
      try { await AS.deleteComment(b.dataset.del); renderComments(contentId); } catch (err) { toast('No se pudo borrar'); }
    };
    const form = $('#commentForm');
    form.onsubmit = async (e) => {
      e.preventDefault();
      const input = $('#commentInput');
      const body = input.value.trim();
      if (!body) return;
      if (AS.sb && !state.user) { toast('Iniciá sesión para comentar'); return openAccountModal(); }
      try {
        await AS.addComment(contentId, body);
        input.value = '';
        renderComments(contentId);
      } catch (err) { toast('Error al comentar: ' + err.message); }
    };
  }

  function timeAgo(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    const s = (Date.now() - d.getTime()) / 1000;
    if (s < 60) return 'ahora';
    if (s < 3600) return Math.floor(s / 60) + ' min';
    if (s < 86400) return Math.floor(s / 3600) + ' h';
    return d.toLocaleDateString('es-AR');
  }

  /* ---------------- REPRODUCTOR ---------------- */
  function openPlayer(ep) {
    if (!ep) return;
    if (!ep.video_url) return toast('Este capítulo todavía no tiene video cargado.');

    const info = window.AS_EMBEDS ? AS_EMBEDS.parse(ep.video_url) : { kind: 'file', src: ep.video_url, provider: null, name: '' };
    if (info.kind === 'none') return toast('La URL del video no es válida.');

    playingEp = ep;
    const modal = $('#playerModal');
    const video = $('#videoPlayer');
    const iframe = $('#iframePlayer');
    const box = $('#videoBox');

    $('#playerTitle').textContent = `${ep.content_title} — T${ep.season_no} E${ep.episode_no}${ep.title ? ' · ' + ep.title : ''}`;
    $('#playerInfo').style.display = 'none';

    const all = state.episodes.filter(e => e.content_id === ep.content_id)
      .sort((a, b) => a.season_no - b.season_no || a.episode_no - b.episode_no);
    const idx = all.findIndex(e => e.id === ep.id);
    $('#prevEpisode').disabled = idx <= 0;
    $('#nextEpisode').disabled = idx < 0 || idx >= all.length - 1;
    $('#prevEpisode').onclick = () => idx > 0 && openPlayer(all[idx - 1]);
    $('#nextEpisode').onclick = () => idx < all.length - 1 && openPlayer(all[idx + 1]);

    // El progreso y el autoguardado solo tienen sentido con archivos propios.
    // En iframes externos no se puede leer el tiempo de reproducción.
    const trackable = info.kind === 'file';

    if (trackable) {
      iframe.style.display = 'none'; iframe.src = '';
      video.style.display = 'block';
      box.classList.remove('vertical');

      const saved = state.progress.find(r => r.episode_id === ep.id);
      video.src = info.src;
      video.load();
      video.onloadedmetadata = () => {
        if (saved && saved.position_seconds > 10 && !saved.completed && saved.position_seconds < video.duration - 15) {
          video.currentTime = saved.position_seconds;
          toast('Retomando donde lo dejaste');
        }
        video.play().catch(() => {});
      };
      video.onerror = () => {
        $('#playerInfo').style.display = 'block';
        $('#playerInfo').textContent = 'No se pudo cargar el video. Verificá que el archivo exista y sea MP4/WebM, o que la URL sea accesible públicamente.';
      };

      const save = () => {
        if (video.duration && isFinite(video.duration)) AS.saveProgress(ep, video.currentTime, video.duration).catch(() => {});
      };
      video.ontimeupdate = () => {
        if (!saveTimer) saveTimer = setTimeout(() => { save(); saveTimer = null; }, 8000);
      };
      video.onpause = save;
      video.onended = () => {
        save();
        const nx = $('#nextEpisode');
        if (!nx.disabled) {
          toast('Siguiente capítulo en 4 s…');
          setTimeout(() => {
            if (modal.classList.contains('open') && playingEp && playingEp.id === ep.id) nx.click();
          }, 4000);
        }
      };
    } else {
      // Plataforma externa: se muestra en iframe
      video.pause();
      video.removeAttribute('src'); video.load();
      video.style.display = 'none';
      video.onloadedmetadata = video.onerror = video.ontimeupdate = video.onpause = video.onended = null;

      const vertical = ['tiktok'].includes(info.provider && info.provider.id);
      box.classList.toggle('vertical', vertical);
      iframe.style.display = 'block';
      iframe.src = info.src;

      $('#playerInfo').style.display = 'block';
      $('#playerInfo').innerHTML = `Reproduciendo desde <strong style="color:${info.provider ? info.provider.color : '#fff'}">${esc(info.name)}</strong>. ` +
        (info.provider && info.provider.note ? `<span style="color:#b9a9cc">${esc(info.provider.note)}</span>` : '') +
        ' El progreso no se guarda en videos externos.';
    }

    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closePlayer() {
    const video = $('#videoPlayer');
    const ep = playingEp;
    if (ep && video.duration && isFinite(video.duration) && video.duration > 0) {
      AS.saveProgress(ep, video.currentTime, video.duration).catch(() => {});
    }
    video.pause(); video.removeAttribute('src'); video.load();
    const iframe = $('#iframePlayer');
    if (iframe) { iframe.src = ''; iframe.style.display = 'none'; }
    const box = $('#videoBox'); if (box) box.classList.remove('vertical');
    playingEp = null;
    $('#playerModal').classList.remove('open');
    if (!$('#seriesPanel').classList.contains('open')) document.body.style.overflow = '';
    // el progreso cambió: refrescamos "Continuar viendo" detrás
    renderRows(); renderLibrary();
    if ($('#seriesPanel').classList.contains('open') && currentDetail) renderSeasons(
      state.episodes.filter(e => e.content_id === currentDetail.id).sort((a, b) => a.season_no - b.season_no || a.episode_no - b.episode_no)
    );
  }

  /* ---------------- BÚSQUEDA ---------------- */
  function runSearch(q) {
    const term = q.trim().toLowerCase();
    const box = $('#searchResults');
    const title = $('#searchTitle');
    if (!box) return;
    if (!term) {
      title.textContent = 'Buscar';
      box.innerHTML = `<div class="empty"><strong>¿Qué querés ver hoy?</strong>Buscá por título, categoría o descripción.</div>`;
      return;
    }
    const res = state.content.filter(c =>
      c.title.toLowerCase().includes(term) ||
      (c.type || '').toLowerCase().includes(term) ||
      (c.description || '').toLowerCase().includes(term)
    );
    title.textContent = `${res.length} resultado${res.length === 1 ? '' : 's'} para “${q.trim()}”`;
    box.innerHTML = res.length
      ? `<div class="grid">${res.map(cardHTML).join('')}</div>`
      : `<div class="empty"><strong>Nada por acá</strong>No encontramos “${esc(q.trim())}”. Probá con otra palabra.</div>`;
  }

  /* ---------------- EVENTOS GLOBALES ---------------- */
  function bindGlobal() {
    // navegación
    $$('[data-nav]').forEach(b => b.onclick = () => showView(b.dataset.nav));
    // tarjetas
    document.addEventListener('click', async (e) => {
      const wl = e.target.closest('[data-wl]');
      if (wl) {
        e.stopPropagation();
        const id = Number(wl.dataset.wl);
        const now = await AS.toggleWatchlist(id);
        toast(now ? 'Agregado a Mi Lista' : 'Quitado de Mi Lista');
        renderRows(); renderLibrary();
        return;
      }
      const card = e.target.closest('.card[data-id]');
      if (card) openDetail(card.dataset.id, card.dataset.resume);
    });

    // hero
    const heroPlay = $('#play');
    if (heroPlay) heroPlay.onclick = () => { if (heroPlay.dataset.id) openDetail(heroPlay.dataset.id); };
    const heroList = $('#list');
    if (heroList) heroList.onclick = async () => {
      if (!heroPlay || !heroPlay.dataset.id) return;
      const id = Number(heroPlay.dataset.id);
      const now = await AS.toggleWatchlist(id);
      heroList.classList.toggle('on', now);
      heroList.innerHTML = now ? '✓ En Mi Lista' : '＋ Mi Lista';
      toast(now ? 'Agregado a Mi Lista' : 'Quitado de Mi Lista');
      renderRows();
    };

    // cerrar detalle
    const closeSeries = $('#closeSeries');
    if (closeSeries) closeSeries.onclick = () => {
      $('#seriesPanel').classList.remove('open');
      if (!$('#playerModal').classList.contains('open')) document.body.style.overflow = '';
      renderRows(); renderLibrary();
    };
    const closePlayerBtn = $('#closePlayer');
    if (closePlayerBtn) closePlayerBtn.onclick = closePlayer;

    // modal genérico
    window.__closeModal = closeModal;
    const cbtn = $('#close');
    if (cbtn) cbtn.onclick = closeModal;

    // avatar
    const av = $('#avatar');
    if (av) av.onclick = () => { showView('config'); };

    // campana -> novedades
    const bell = $('#bell');
    if (bell) bell.onclick = () => {
      const recent = [...state.content].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)).slice(0, 5);
      setModal('🔔 Novedades', recent.length
        ? 'Lo último agregado:<br><br>' + recent.map(c => '• ' + esc(c.title)).join('<br>')
        : 'Todavía no hay novedades.');
    };

    // buscador
    const form = $('#searchForm');
    if (form) form.onsubmit = (e) => { e.preventDefault(); showView('search'); runSearch($('#searchInput').value); };
    const input = $('#searchInput');
    if (input) input.oninput = () => { showView('search'); runSearch(input.value); };

    // botón limpiar búsqueda
    document.addEventListener('click', e => {
      if (e.target.closest('[data-clear-search]')) { if (input) input.value = ''; runSearch(''); }
    });

    // ESC
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if ($('#playerModal').classList.contains('open')) return closePlayer();
      if ($('#seriesPanel').classList.contains('open')) return closeSeries.click();
      if ($('#modal').classList.contains('open')) return closeModal();
    });

    // scroll lock al cerrar paneles con click de fondo
    $('#seriesPanel').addEventListener('click', e => { if (e.target.id === 'seriesPanel') closeSeries.click(); });
    $('#playerModal').addEventListener('click', e => { if (e.target.id === 'playerModal') closePlayer(); });
    $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  }

  function setModal(title, html) {
    $('#mt').textContent = title;
    $('#mp').innerHTML = html;
    const extra = $('#modalExtra'); if (extra) extra.innerHTML = '';
    $('#modalPlay').style.display = 'none';
    $('#modal').classList.add('open');
  }

  function closeModal() { $('#modal').classList.remove('open'); }

  /* ---------------- BOOT ---------------- */
  async function boot() {
    // skeleton inicial
    const rows = $('#rows');
    if (rows) rows.innerHTML = `<section><div class="grid">${Array.from({ length: 8 }).map(() => '<div class="skeleton"></div>').join('')}</div></section>`;

    if (window.AS.sb) await AS.refreshUser();
    await Promise.all([AS.loadSettings(), AS.loadContent()]);
    await AS.loadUserData();

    if (AS.sb) {
      AS.sb.auth.onAuthStateChange(async () => { await AS.refreshUser(); await AS.loadUserData(); });
    }

    renderHero(); renderFilters(); renderRows(); updateAvatar(); bindGlobal();
    showView('home');

    if (AS.demo) {
      toast('Modo demo: configurá js/supabase-config.js para conectar tu Supabase');
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
  window.AS_UI = { showView, openDetail, openPlayer, toast };
})();
