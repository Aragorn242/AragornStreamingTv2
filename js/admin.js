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
  const LIMITE_MB = AS.cfg.STORAGE_FILE_LIMIT_MB || AS.cfg.MAX_VIDEO_MB || 50;
  const LIMIT_VID = (AS.cfg.MAX_VIDEO_MB || LIMITE_MB) * 1024 * 1024;
  // Supabase corta en el límite del proyecto aunque la app permita más
  const LIMIT_HARD = LIMITE_MB * 1024 * 1024;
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
    if (tab === 'import') return renderImport(body);
    if (tab === 'videos') return renderVideos(body);
    if (tab === 'content') return renderContent(body);
    if (tab === 'episodes') return renderEpisodes(body);
  }

  /* ==========================================================
     PESTAÑA: IMPORTAR (pegando el HTML de la entrada)
     ========================================================== */
  function renderImport(body) {
    body.innerHTML = `
      <div class="note">
        <strong>Importá una serie completa pegando el HTML de la entrada.</strong><br>
        Funciona con plantillas tipo Blogspot/TMDB que tengan <code>[stt/Serie]</code>,
        <code>.bs-title</code> y capítulos con <code>option-1-url</code>.
        Detecta título, año, sinopsis, portada, fondo, trailer, temporadas y <strong>todos los capítulos</strong>.
      </div>

      <label class="field"><span>Pegá acá el HTML de la entrada</span>
        <textarea id="impHtml" style="min-height:200px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px"
          placeholder="[stt/Serie]&#10;[hd/HD]&#10;&#10;&lt;!-- TITULO DE LA ENTRADA: ... --&gt;&#10;&lt;div class=&quot;poster&quot;&gt;...&lt;/div&gt;"></textarea>
      </label>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
        <button class="admin-btn admin-primary" id="impAnalizar">🔍 Analizar</button>
        <button class="admin-btn admin-secondary" id="impLimpiar">Limpiar</button>
      </div>
      <div id="impResultado"></div>
    `;

    const ta = $('#impHtml');
    const res = $('#impResultado');

    $('#impLimpiar').onclick = () => { ta.value = ''; res.innerHTML = ''; };

    $('#impAnalizar').onclick = () => {
      if (!window.AS_IMPORTADOR) return toast('Falta cargar el importador', 'error');
      const r = AS_IMPORTADOR.analizar(ta.value);
      if (!r.ok) {
        res.innerHTML = `<div class="note" style="border-left-color:#e35454;color:#ffb3b3">${esc(r.error)}</div>`;
        return;
      }
      mostrarImport(r.datos);
    };
  }

  /* ---------- Asignar videos a capítulos que ya existen ---------- */
  function parseMapa(txt) {
    const out = {};
    (txt || '').split('\n').forEach(linea => {
      const m = linea.match(/^\s*(?:(\d+)\s*[xX]\s*(\d+)|(\d+))\s*[|:\t]\s*(\S.*)$/);
      if (!m) return;
      const clave = m[1] ? `${+m[1]}x${+m[2]}` : `*x${+m[3]}`;
      out[clave] = m[4].trim();
    });
    return out;
  }

  /* ==========================================================
     PESTAÑA: VIDEOS (asignar URLs a capítulos ya existentes)
     ========================================================== */
  function renderVideos(body) {
    body.innerHTML = `
      <div class="note">
        <strong>Poné los videos de una serie ya cargada.</strong><br>
        Elegí la serie, pegá el mapa de videos y se los asigno a los capítulos
        que ya existen. Nada se duplica ni se borra.
      </div>

      <label class="field"><span>Serie</span>
        <select id="asigSerie"><option value="">Cargando…</option></select>
      </label>

      <div class="note" style="margin-top:14px">
        <strong>Formato del mapa</strong> — una línea por capítulo:<br>
        <code style="font-size:11.5px;display:block;margin-top:6px;line-height:1.8">1 | https://raw.githubusercontent.com/tu-user/tu-repo/main/videos/c01.mp4<br>
        2 | https://raw.githubusercontent.com/tu-user/tu-repo/main/videos/c02.mp4<br>
        1x5 | https://ejemplo.com/t1-cap5.mp4</code>
        Acepta <code>numero</code> (si es una sola temporada) o <code>temporadaxcapitulo</code>.
      </div>
      <label class="field"><span>Mapa de videos</span>
        <textarea id="asigMapa" style="min-height:150px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px"
          placeholder="1 | https://raw.githubusercontent.com/Aragorn242/AragornStreamingTv2/main/videos/c01.mp4&#10;2 | https://raw.githubusercontent.com/Aragorn242/AragornStreamingTv2/main/videos/c02.mp4"></textarea>
      </label>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
        <button class="admin-btn admin-secondary" id="asigVer">👁 Ver qué va a cambiar</button>
        <button class="admin-btn admin-primary" id="asigBtn">🔗 Asignar videos</button>
      </div>
      <div id="asigResultado"></div>
    `;
    inicializarAsignador();
  }

  function inicializarAsignador() {
    const sel = $('#asigSerie');
    const series = state.content.slice().sort((a, b) => a.title.localeCompare(b.title));
    sel.innerHTML = '<option value="">Elegí una serie…</option>' +
      series.map(c => {
        const n = state.episodes.filter(e => e.content_id === c.id).length;
        return `<option value="${c.id}">${esc(c.title)} (${n} capítulos)</option>`;
      }).join('');

    const calcular = () => {
      const id = Number(sel.value);
      if (!id) return { error: 'Elegí una serie primero.' };
      const eps = state.episodes.filter(e => e.content_id === id);
      if (!eps.length) return { error: 'Esa serie no tiene capítulos cargados.' };
      const mapa = parseMapa($('#asigMapa').value);
      const claves = Object.keys(mapa);
      if (!claves.length) return { error: 'Pegá el mapa de videos (formato: número | URL).' };

      const cambios = [];
      eps.forEach(e => {
        const url = mapa[`${e.season_no}x${e.episode_no}`] || mapa[`*x${e.episode_no}`];
        if (url && url !== e.video_url) cambios.push({ ep: e, url });
      });

      // ¿qué números del mapa no existen en la serie?
      const existentes = new Set(eps.map(e => `${e.season_no}x${e.episode_no}`));
      const huerfanos = claves.filter(k => {
        if (k.startsWith('*x')) return !existentes.has(`1x${k.slice(2)}`) && !eps.some(e => `*x${e.episode_no}` === k);
        return !existentes.has(k);
      });
      const yaTienen = eps.filter(e => e.video_url).length;
      return { eps, mapa, cambios, huerfanos, yaTienen };
    };

    $('#asigVer').onclick = () => {
      const r = calcular();
      const box = $('#asigResultado');
      if (r.error) { box.innerHTML = `<div class="note" style="border-left-color:#e35454;color:#ffb3b3">${esc(r.error)}</div>`; return; }
      const lista = r.cambios.length
        ? r.cambios.map(c => `<div class="admin-row" style="margin:4px 0;padding:7px 10px">
             <div style="min-width:0"><strong style="font-size:13px">T${c.ep.season_no}E${c.ep.episode_no} · ${esc(c.ep.title || '')}</strong>
             <small style="word-break:break-all">${esc(c.url)}</small></div></div>`).join('')
        : '<div style="color:#8b7fa0;font-size:13px">Ningún capítulo va a cambiar.</div>';
      box.innerHTML = `
        <div class="note" style="border-left-color:#43c07b">
          <strong style="color:#8ce0b3">Se van a asignar ${r.cambios.length} video(s)</strong>
          ${r.yaTienen ? ` · ${r.yaTienen} capítulo(s) ya tenían video` : ''}
          ${r.huerfanos.length ? `<br><span style="color:#f0c674">⚠ ${r.huerfanos.length} número(s) del mapa no existen en esta serie: ${esc(r.huerfanos.join(', '))}</span>` : ''}
        </div>
        <div style="max-height:300px;overflow:auto">${lista}</div>`;
    };

    $('#asigBtn').onclick = async () => {
      const r = calcular();
      const box = $('#asigResultado');
      if (r.error) { box.innerHTML = `<div class="note" style="border-left-color:#e35454;color:#ffb3b3">${esc(r.error)}</div>`; return; }
      if (!r.cambios.length) { box.innerHTML = '<div class="note">No hay nada para asignar.</div>'; return; }

      const btn = $('#asigBtn');
      btn.disabled = true;
      let ok = 0, fallidos = [];
      for (let i = 0; i < r.cambios.length; i++) {
        const { ep, url } = r.cambios[i];
        btn.textContent = `Guardando ${i + 1} de ${r.cambios.length}…`;
        try {
          await AS.admin.saveEpisode({
            id: ep.id, content_id: ep.content_id, content_title: ep.content_title,
            season_no: ep.season_no, episode_no: ep.episode_no, title: ep.title,
            video_url: url, duration_seconds: ep.duration_seconds
          });
          ep.video_url = url;
          ok++;
        } catch (e) { fallidos.push(`T${ep.season_no}E${ep.episode_no}`); }
      }
      btn.disabled = false;
      btn.textContent = '🔗 Asignar videos';
      box.innerHTML = `<div class="note" style="border-left-color:#43c07b">
        <strong style="color:#8ce0b3">✅ ${ok} video(s) asignados</strong>
        ${fallidos.length ? `<br><span style="color:#f0c674">Fallaron: ${esc(fallidos.join(', '))}</span>` : ''}
        <br><br>Recargá la página pública con <code>Ctrl + F5</code> y probá reproducir.
      </div>`;
      toast(`${ok} video(s) asignados`, 'ok');
    };
  }

  function mostrarImport(d) {
    const res = $('#impResultado');
    const existe = state.content.find(c => c.title.toLowerCase() === d.title.toLowerCase());
    const eps = d.temporadas.flatMap(t => t.episodios);
    const conVideo = eps.filter(e => e.video_url).length;

    res.innerHTML = `
      <div class="note" style="border-left-color:#43c07b">
        <strong style="color:#8ce0b3">✓ Detectado correctamente</strong>
      </div>

      <div style="display:flex;gap:16px;flex-wrap:wrap;background:#0c0a10;border:1px solid #302537;border-radius:10px;padding:14px;margin-bottom:16px">
        ${d.cover_url ? `<img src="${esc(d.cover_url)}" alt="" style="width:88px;height:132px;object-fit:cover;border-radius:8px;background:#221a30" onerror="this.style.display='none'">` : ''}
        <div style="flex:1;min-width:200px">
          <h3 style="margin:0 0 6px;font-size:17px">${esc(d.title)}${d.year ? ' <span style="color:#8b7fa0;font-weight:400">· ' + d.year + '</span>' : ''}</h3>
          <div style="font-size:12.5px;color:#b3a8c4;line-height:1.8">
            <div>Tipo: <strong>${esc(d.type)}</strong>${d.score ? ' · Puntaje TMDB: <strong>' + d.score + '</strong>' : ''}</div>
            <div>Temporadas: <strong>${d.temporadas.length}</strong> · Capítulos: <strong>${eps.length}</strong> · Con video: <strong style="color:${conVideo ? '#8ce0b3' : '#f0c674'}">${conVideo}</strong></div>
            ${d.generos.length ? `<div>Géneros: ${d.generos.map(g => `<span class="tag" style="position:static;display:inline-block;margin:2px 4px 0 0">${esc(g)}</span>`).join(' ')}</div>` : ''}
            ${d.description ? `<div style="margin-top:6px;color:#8b7fa0;font-style:italic">${esc(d.description.slice(0, 180))}${d.description.length > 180 ? '…' : ''}</div>` : ''}
          </div>
        </div>
      </div>

      ${existe ? `<div class="note" style="border-left-color:#f0c674;color:#f0c674">
        ⚠ Ya existe un contenido llamado "<strong>${esc(existe.title)}</strong>".
        Si continuás se va a crear otro con el mismo nombre y va a fallar. Cambiá el título o borrá el existente primero.
      </div>` : ''}

      ${conVideo < eps.length ? `<div class="note" style="border-left-color:#f0c674;color:#e8d0a0">
        ${eps.length - conVideo} capítulo(s) vienen <strong>sin URL de video</strong> (los <code>option-1-url</code> están vacíos en el HTML).
        Se van a crear igual, pero no se van a poder reproducir hasta que les pongas un video.
      </div>` : ''}

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
        <button class="admin-btn admin-primary" id="impGuardar">⬇ Crear serie con ${eps.length} capítulos</button>
        <button class="admin-btn admin-secondary" id="impCancelar">Cancelar</button>
      </div>

      <details style="margin-top:8px">
        <summary style="cursor:pointer;color:#c98bf5;font-size:13px">Ver los ${eps.length} capítulos detectados</summary>
        <div style="max-height:320px;overflow:auto;margin-top:10px">
          ${d.temporadas.map(t => `
            <div style="margin-bottom:12px">
              <strong style="font-size:12.5px;color:#c98bf5">Temporada ${t.numero}</strong>
              ${t.episodios.map(e => `
                <div class="admin-row" style="margin:4px 0;padding:8px 10px">
                  <div style="min-width:0">
                    <strong style="font-size:13px">${e.episode_no}. ${esc(e.title || 'Sin título')}</strong>
                    <small>${e.duration_seconds ? Math.round(e.duration_seconds / 60) + ' min' : 'sin duración'} ·
                    ${e.video_url ? '<span style="color:#8ce0b3">con video</span>' : '<span style="color:#f0c674">sin video</span>'}</small>
                  </div>
                </div>`).join('')}
            </div>`).join('')}
        </div>
      </details>

      <div class="note" style="margin-top:16px">
        <strong>🗺 Mapa de videos (opcional)</strong><br>
        Si ya tenés los enlaces de los capítulos, pegalos acá: uno por línea con el formato
        <code>numero | url</code>. Ejemplo:<br>
        <code style="font-size:11.5px;display:block;margin-top:6px;line-height:1.7">1 | https://github.com/tu-user/tu-repo/releases/download/videos/jjk-01.mp4<br>
        2 | https://github.com/tu-user/tu-repo/releases/download/videos/jjk-02.mp4</code>
        También acepta <code>temporada x capitulo | url</code> (ej: <code>1x5 | https://…</code>).
      </div>
      <label class="field"><span>Enlaces de los capítulos</span>
        <textarea id="impMapa" style="min-height:110px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px"
          placeholder="1 | https://…/cap01.mp4&#10;2 | https://…/cap02.mp4"></textarea>
      </label>

    `;

    $('#impCancelar').onclick = () => { $('#impResultado').innerHTML = ''; };

    $('#impGuardar').onclick = async () => {
      // aplicar el mapa de videos si lo pegó
      const mapaTxt = ($('#impMapa') && $('#impMapa').value || '').trim();
      if (mapaTxt) {
        const asignados = {};
        mapaTxt.split('\n').forEach(linea => {
          const m = linea.match(/^\s*(?:(\d+)\s*[xX]\s*(\d+)|(\d+))\s*[|:\t]\s*(\S.*)$/);
          if (!m) return;
          const clave = m[1] ? `${+m[1]}x${+m[2]}` : `*x${+m[3]}`;
          asignados[clave] = m[4].trim();
        });
        eps.forEach(e => {
          const u = asignados[`${e.season_no}x${e.episode_no}`] || asignados[`*x${e.episode_no}`];
          if (u) e.video_url = u;
        });
      }

      const btn = $('#impGuardar');
      btn.disabled = true;
      btn.textContent = 'Creando…';
      try {
        // 1) crear el contenido
        await AS.admin.saveContent({
          title: d.title, type: d.type, year: d.year, description: d.description,
          cover_url: d.cover_url, backdrop_url: d.backdrop_url, trailer_url: d.trailer_url,
          featured: false
        });
        await AS.loadContent();

        const creado = state.content.find(c => c.title === d.title);
        if (!creado) throw new Error('Se creó el contenido pero no lo pude encontrar. Recargá la lista.');

        // 2) crear los capítulos (de a uno, informando el progreso)
        let ok = 0, fallidos = [];
        const finalConVideo = eps.filter(e => e.video_url).length;
        for (let i = 0; i < eps.length; i++) {
          const e = eps[i];
          btn.textContent = `Capítulos: ${i + 1} de ${eps.length}…`;
          try {
            await AS.admin.saveEpisode({
              content_id: creado.id, content_title: creado.title,
              season_no: e.season_no, episode_no: e.episode_no,
              title: e.title, video_url: e.video_url,
              duration_seconds: e.duration_seconds
            });
            ok++;
          } catch (err) {
            fallidos.push(`${e.season_no}x${e.episode_no}`);
          }
        }
        await AS.loadContent();

        res.innerHTML = `<div class="note" style="border-left-color:#43c07b">
          <strong style="color:#8ce0b3">✅ Importación completa</strong><br>
          Se creó <strong>${esc(d.title)}</strong> con <strong>${ok}</strong> capítulos.
          ${fallidos.length ? `<br><span style="color:#f0c674">No se pudieron crear: ${fallidos.join(', ')}</span>` : ''}
          ${finalConVideo < eps.length ? `<br><span style="color:#f0c674">Recordá: ${eps.length - finalConVideo} capítulos quedaron sin video (podés completarlos en la pestaña Capítulos).</span>` : '<br><span style="color:#8ce0b3">Todos los capítulos tienen video.</span>'}
          <br><br>Ya podés verla en la página principal.
        </div>
        <button class="admin-btn admin-primary" onclick="document.querySelector('.admin-tab[data-tab=\'content\']').click()">Ver en Contenido</button>`;
        toast(`Importado: ${ok} capítulos`, 'ok');
      } catch (e) {
        toast('Error: ' + e.message, 'error');
        btn.disabled = false;
        btn.textContent = 'Reintentar';
      }
    };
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
        <span class="hint">El límite de tu proyecto Supabase es <strong>${LIMITE_MB} MB por archivo</strong>.
        Si tu video pesa más, comprimilo abajo antes de subirlo.</span></label>

      <div id="zonaCompresor" style="display:none;margin:10px 0;padding:12px;background:#101a14;border:1px solid #1f4a33;border-radius:10px">
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
          <strong style="font-size:13.5px;color:#8ce0b3">🗜 Comprimir antes de subir</strong>
          <span id="pesoInfo" style="font-size:12.5px;color:#9db5a8"></span>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <select id="zCalidad" class="admin-input" style="max-width:190px;margin:0;padding:9px">
            <option value="480">Calidad baja (480p · ~150 MB/h)</option>
            <option value="720" selected>Calidad media (720p · ~350 MB/h)</option>
            <option value="1080">Calidad alta (1080p · ~700 MB/h)</option>
          </select>
          <button class="admin-btn admin-primary" id="btnComprimir" type="button">Comprimir ahora</button>
        </div>
        <div id="zProg" style="display:none;margin-top:10px">
          <div style="height:6px;background:#2a2038;border-radius:4px;overflow:hidden"><div id="zBar" style="height:100%;width:0;background:linear-gradient(90deg,#2fa36b,#8ce0b3);transition:width .3s"></div></div>
          <small class="hint" id="zTxt"></small>
        </div>
        <div id="zEstimacion"></div>
        <small class="hint" id="zNota" style="margin-top:8px"></small>
      </div>
      <div id="upProg" style="display:none;margin:8px 0">
        <div style="height:6px;background:#2a2038;border-radius:4px;overflow:hidden"><div id="upBar" style="height:100%;width:0;background:linear-gradient(90deg,#701bd4,#c77dff);transition:width .3s"></div></div>
        <small class="hint" id="upTxt"></small>
      </div>
      <label class="field"><span>…o pegá la URL del video</span>
        <div style="display:flex;gap:8px;align-items:stretch;flex-wrap:wrap">
          <input id="e_url" type="url" value="${esc(ep?.video_url || '')}" placeholder="https://…/video.mp4"
                 style="flex:1;min-width:220px">
          <button class="admin-btn admin-secondary" id="btnProbar" type="button" style="white-space:nowrap">🔍 Probar</button>
        </div>
        <span class="hint">Sirve un MP4/WebM directo o un enlace de cualquier plataforma que permita embed
        (YouTube, Vimeo, Dailymotion, Archive.org, Streamable, Twitch, Odysee, Rumble, Bunny, Cloudflare, Drive…).</span>
      </label>
      <div id="embedPreview" style="display:none;margin:10px 0;padding:12px;background:#0c0a10;border:1px solid #302537;border-radius:10px">
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px">
          <span id="embedBadge" style="font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:6px;background:#701bd4;color:#fff"></span>
          <span id="embedMsg" style="font-size:12.5px;color:#b3a8c4"></span>
        </div>
        <div id="embedFrameBox"></div>
      </div>
      <details style="margin:10px 0;font-size:12.5px;color:#b3a8c4">
        <summary style="cursor:pointer;color:#c98bf5">Ver plataformas soportadas</summary>
        <div id="provList" style="margin-top:8px;line-height:1.9"></div>
      </details>
      <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">
        <button class="admin-btn admin-primary" id="saveEp">${isEdit ? 'Guardar capítulo' : 'Crear capítulo'}</button>
        <button class="admin-btn admin-secondary" id="cancelBtn">Cancelar</button>
      </div>
      <p class="err" id="e_err"></p>
    `;
    $('#backBtn').onclick = $('#cancelBtn').onclick = () => editEpisodes(contentId);

    // --- vista previa del embed ---
    const provList = $('#provList');
    if (provList && window.AS_EMBEDS) {
      provList.innerHTML = AS_EMBEDS.SUPPORTED
        .map(p => `<div>· <strong style="color:#e8dff5">${esc(p.name)}</strong>${p.note ? ' <span style="color:#8b7fa0">— ' + esc(p.note) + '</span>' : ''}</div>`)
        .join('') + '<div style="margin-top:6px;color:#8b7fa0">También cualquier <code>.mp4</code> / <code>.webm</code> directo.</div>';
    }

    const urlInput = $('#e_url');
    const prevBox = $('#embedPreview');
    const badge = $('#embedBadge');
    const msg = $('#embedMsg');
    const frameBox = $('#embedFrameBox');
    const checkUrl = () => {
      const val = urlInput.value.trim();
      if (!val || !window.AS_EMBEDS) { prevBox.style.display = 'none'; frameBox.innerHTML = ''; return; }
      const info = AS_EMBEDS.parse(val);
      prevBox.style.display = 'block';
      frameBox.innerHTML = '';
      if (info.kind === 'none') {
        badge.textContent = 'No reconocida';
        badge.style.background = '#6b2020';
        msg.textContent = 'No pudimos identificar el formato. Revisá el enlace.';
        return;
      }
      badge.textContent = info.name;
      badge.style.background = info.provider ? info.provider.color : '#2a7a4f';
      if (info.kind === 'iframe') {
        msg.textContent = 'Se va a reproducir en un iframe.';
        frameBox.innerHTML = `<iframe src="${esc(info.src)}" style="width:100%;aspect-ratio:16/9;border:0;border-radius:8px;background:#000"
          allow="accelerometer;autoplay;encrypted-media;gyroscope;picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
      } else {
        msg.textContent = 'Archivo directo: se reproduce con el reproductor nativo y guarda progreso.';
        frameBox.innerHTML = `<video src="${esc(info.src)}" controls preload="metadata" style="width:100%;max-height:200px;border-radius:8px;background:#000"></video>`;
      }
    };
    // ---- compresor en el navegador ----
    const zona = $('#zonaCompresor');
    const fileInput = $('#e_file');
    let archivoParaSubir = null;

    const KBD = { 480: 700, 720: 1400, 1080: 3000 };

    const actualizarZona = async () => {
      const f = fileInput.files[0];
      archivoParaSubir = null;
      if (!f) { zona.style.display = 'none'; return; }
      zona.style.display = 'block';
      const excede = f.size > LIMIT_HARD;
      const cerca = f.size > LIMIT_HARD * 0.8;
      $('#pesoInfo').innerHTML = `${mb(f.size)} · ` + (excede
        ? `<span style="color:#ff8f8f"><strong>supera el límite de ${LIMITE_MB} MB</strong> — hay que comprimir</span>`
        : cerca
          ? `<span style="color:#f0c674">cerca del límite de ${LIMITE_MB} MB</span>`
          : `<span style="color:#8ce0b3">entra en el límite de ${LIMITE_MB} MB</span>`);
      // Si no entra, preseleccionar la calidad que sí lo deja pasar
      if (excede) {
        const sel = $('#zCalidad');
        const grave = f.size > LIMIT_HARD * 8;
        sel.value = grave ? '480' : (f.size > LIMIT_HARD * 3 ? '720' : '1080');
      }
      const b = $('#btnComprimir');
      b.classList.toggle('pulse', excede);

      // estimación: ¿va a entrar en el límite?
      let est = '';
      if (window.AS_COMPRESOR && AS_COMPRESOR.metadata) {
        try {
          const meta = await AS_COMPRESOR.metadata(f);
          const min = meta.duracion / 60;
          const kbps = AS_COMPRESOR.bitrateParaTamano(meta.duracion, LIMITE_MB * 0.9, 128);
          const viable = kbps >= 300;
          const pesoEstimado = viable ? LIMITE_MB * 0.9 : (Math.max(200, kbps) + 128) * meta.duracion * 1000 / 8 / 1024 / 1024;
          est = `<div style="margin-top:8px;font-size:12.5px;line-height:1.6;padding-top:8px;border-top:1px solid #1f4a33">
            ${meta.alto ? `${meta.ancho}×${meta.alto} · ` : ''}${min >= 1 ? min.toFixed(0) + ' min' : meta.duracion.toFixed(0) + ' s'} · ` +
            (viable
              ? `<span style="color:#8ce0b3">✓ entra en el límite comprimido (~${pesoEstimado.toFixed(0)} MB a ~${kbps} kbps)</span>`
              : `<span style="color:#ff8f8f">✗ muy largo para ${LIMITE_MB} MB: incluso al mínimo quedaría en ~${pesoEstimado.toFixed(0)} MB</span>`) +
            `</div>`;
        } catch (e) { est = ''; }
      }
      const nota = $('#zNota');
      const estBox = document.getElementById('zEstimacion');
      if (estBox) estBox.innerHTML = est;
      if (!window.AS_COMPRESOR || !AS_COMPRESOR.soportado()) {
        nota.textContent = 'Tu navegador no soporta compresión en línea. Comprimí el archivo con la herramienta incluida (comprimir_video.py) o con HandBrake.';
        $('#btnComprimir').disabled = true;
      } else {
        nota.innerHTML = 'La compresión se hace en tu compu (no se sube nada mientras comprime). Tarda más o menos lo que dura el video. ' +
          'El resultado reemplaza al archivo original en la subida. También podés comprimirlo con <code>herramientas/comprimir_video.py</code> (mejor calidad).';
      }
    };
    fileInput.onchange = actualizarZona;

    $('#btnComprimir').onclick = async () => {
      const f = fileInput.files[0];
      if (!f) return;
      const alto = Number($('#zCalidad').value);
      const btn = $('#btnComprimir');
      const prog = $('#zProg'), bar = $('#zBar'), txt = $('#zTxt');
      prog.style.display = 'block';
      btn.disabled = true; btn.textContent = 'Comprimiendo…';
      try {
        // Elegimos el bitrate para que ENTRE en el límite del proyecto,
        // sin bajar de la calidad mínima aceptable.
        let kbpsFinal = KBD[alto] || 1400;
        try {
          const meta = await AS_COMPRESOR.metadata(f);
          const objetivo = LIMITE_MB * 0.9;
          const calc = AS_COMPRESOR.bitrateParaTamano(meta.duracion, objetivo, 128);
          if (calc > 0 && calc < kbpsFinal) kbpsFinal = Math.max(250, calc);
        } catch (e) {}
        const nuevo = await AS_COMPRESOR.comprimir(f, {
          maxAlto: alto, fpsMax: 30, kbps: kbpsFinal,
          onProgress: (pct, t) => { bar.style.width = pct + '%'; txt.textContent = t; }
        });
        if (nuevo.size > LIMIT_HARD) {
          txt.innerHTML = `⚠ Quedó en ${mb(nuevo.size)}, todavía arriba del límite de ${LIMITE_MB} MB. ` +
            `Probá con calidad 480p o comprimilo con el script de ffmpeg.`;
        } else {
          archivoParaSubir = nuevo;
          txt.innerHTML = `✅ ${mb(f.size)} → <strong style="color:#8ce0b3">${mb(nuevo.size)}</strong>
            (${Math.round(100 * (1 - nuevo.size / f.size))}% menos). Se va a subir esta versión.`;
        }
        toast('Video comprimido: ' + mb(nuevo.size), 'ok');
      } catch (e) {
        txt.textContent = '❌ ' + e.message;
        toast('No se pudo comprimir: ' + e.message, 'error');
      } finally {
        btn.disabled = false; btn.textContent = 'Comprimir ahora';
      }
    };

    // ---- probar que el enlace realmente reproduzca ----
    const probar = async () => {
      const val = urlInput.value.trim();
      if (!val) return toast('Pegá una URL primero', 'error');
      const info = AS_EMBEDS.parse(val);
      const btn = $('#btnProbar');
      btn.disabled = true; btn.textContent = 'Probando…';
      const caja = document.getElementById('testResultado') || (() => {
        const d = document.createElement('div');
        d.id = 'testResultado';
        d.style.cssText = 'margin-top:10px;padding:10px;background:#0c0a10;border:1px solid #302537;border-radius:8px;font-size:12.5px;line-height:1.6';
        $('#zProg').after(d);
        return d;
      })();
      caja.innerHTML = 'Conectando…';

      if (info.kind === 'iframe') {
        caja.innerHTML = `<span style="color:#8ce0b3">✓ ${esc(info.name)}</span> — es un reproductor embebido. ` +
          `Si se ve la vista previa de arriba, va a funcionar.`;
      } else {
        // archivo directo: comprobamos que el navegador lo pueda abrir
        const r = await new Promise(res => {
          const v = document.createElement('video');
          v.muted = true; v.preload = 'metadata'; v.src = val;
          let hecho = false;
          const fin = (ok, msg, extra) => { if (!hecho) { hecho = true; res({ ok, msg, extra }); } };
          v.onloadedmetadata = () => fin(true, 'reproduce', { dur: v.duration, w: v.videoWidth, h: v.videoHeight });
          v.onerror = () => fin(false, 'el navegador no pudo abrirlo (código ' + (v.error ? v.error.code : '?') + ')');
          setTimeout(() => fin(false, 'sin respuesta en 20 s'), 20000);
        });
        if (r.ok) {
          const min = Math.floor(r.extra.dur / 60), seg = Math.round(r.extra.dur % 60);
          const size = (r.extra.w && r.extra.h) ? `${r.extra.w}×${r.extra.h}` : '';
          caja.innerHTML = `<span style="color:#8ce0b3">✓ Reproduce correctamente</span><br>` +
            `${size} · ${min}m ${seg}s · duración detectada. ` +
            `<span style="color:#9db5a8">Este archivo guarda progreso y "continuar viendo".</span>`;
        } else {
          caja.innerHTML = `<span style="color:#ff8f8f">✗ No se pudo reproducir</span><br>${esc(r.msg)}<br>` +
            `<span style="color:#8b7fa0">Revisá que el archivo esté público y que la URL apunte al video directo ` +
            `(no a la página que lo contiene).</span>`;
        }
      }
      btn.disabled = false; btn.textContent = '🔍 Probar enlace';
    };
    const btnProbar = $('#btnProbar');
    if (btnProbar) btnProbar.onclick = probar;

    urlInput.oninput = checkUrl;
    urlInput.onchange = checkUrl;
    if (ep && ep.video_url) checkUrl();
    $('#saveEp').onclick = async () => {
      const btn = $('#saveEp');
      const err = $('#e_err');
      err.textContent = '';
      const epNo = Number($('#e_no').value);
      if (!epNo || epNo < 1) { err.textContent = 'Indicá un número de capítulo válido.'; return; }
      btn.disabled = true; btn.textContent = 'Guardando…';
      try {
        let url = $('#e_url').value.trim() || (ep ? ep.video_url : null);
        if (url && window.AS_EMBEDS) {
          const info = AS_EMBEDS.parse(url);
          if (info.kind === 'none') { err.textContent = 'Esa URL no parece un video válido.'; return; }
        }
        const file = archivoParaSubir || $('#e_file').files[0];
        if (file) {
          if (file.size > LIMIT_HARD) {
            throw new Error(`Este archivo pesa ${mb(file.size)} y Supabase acepta hasta ${LIMITE_MB} MB. ` +
              `Comprimilo primero con el botón "Comprimir ahora" (o con herramientas/comprimir_video.py).`);
          }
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
