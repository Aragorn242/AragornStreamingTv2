/* ==========================================================
   db.js — CAPA DE DATOS (Supabase + modo demo/local)
   ========================================================== */
(function () {
  'use strict';

  const cfg = window.AS_CONFIG || {};

  /* Normaliza lo que sea que el usuario pegue y lo convierte en
     https://<project-ref>.supabase.co
     Acepta: la Project URL, la URL del dashboard, el ref suelto,
     o una URL con /rest/v1 al final. */
  function normalizeUrl(raw) {
    if (!raw) return '';
    let v = String(raw).trim().replace(/\/+$/, '');
    // https://supabase.com/dashboard/project/<ref>/...
    let m = v.match(/dashboard\/project\/([a-z0-9-]+)/i);
    if (m) return `https://${m[1]}.supabase.co`;
    // https://<ref>.supabase.co/rest/v1
    m = v.match(/^https?:\/\/([a-z0-9-]+)\.supabase\.(?:co|in)/i);
    if (m) return `https://${m[1]}.supabase.co`;
    // ref suelto (20 caracteres alfanuméricos)
    m = v.match(/^([a-z0-9]{15,30})$/i);
    if (m) return `https://${m[1]}.supabase.co`;
    return v;
  }
  cfg.SUPABASE_URL = normalizeUrl(cfg.SUPABASE_URL);

  const hasCreds =
    cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY &&
    !/TU-PROYECTO/i.test(cfg.SUPABASE_URL) &&
    !/^TU-/.test(cfg.SUPABASE_ANON_KEY) &&
    /^https:\/\/[a-z0-9-]+\.supabase\.(co|in)$/i.test(String(cfg.SUPABASE_URL).replace(/\/+$/, ''));

  let sb = null;
  if (hasCreds && window.supabase && window.supabase.createClient) {
    sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  }

  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  const state = {
    demo: !sb,
    user: null,
    isAdmin: false,
    settings: {
      site_name: cfg.FALLBACK_NAME || 'AragornStreamingTV',
      hero_title: 'AragornStreamingTV',
      hero_description: 'Series, Películas, Anime, y mucho más... ¡Disfruta sin límites!',
      slogan: 'Tu mundo de streaming, en un solo lugar',
      hero_image: null, brand_image: null, logo_image: null
    },
    content: [],
    episodes: [],
    watchlist: [],
    progress: [],
    profile: null,
    profiles: []
  };

  /* ---------------- utilidades ---------------- */
  const uid = () => {
    if (state.user) return state.user.id;
    let g = LS.get('as_guest_id', null);
    if (!g) { g = 'guest_' + Math.random().toString(36).slice(2, 10); LS.set('as_guest_id', g); }
    return g;
  };
  const lsKey = (name) => `as_${name}_${uid()}`;

  // Portadas generadas (SVG inline) para el modo demo: sin imágenes de terceros.
  const COVER_PALETTES = [
    ['#701bd4','#2b0a4d'], ['#1f6feb','#0a1d3d'], ['#d1467b','#3d0a22'],
    ['#2fa36b','#0a2b1d'], ['#e0913a','#3d2405'], ['#8b5cf6','#2a1150'],
    ['#0ea5b7','#032a30'], ['#e35454','#3d0f0f']
  ];
  function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000; return h; }
  function demoCover(title, type, i) {
    const pal = COVER_PALETTES[hashStr(title) % COVER_PALETTES.length];
    const words = String(title).split(' ');
    const lines = [];
    let cur = '';
    words.forEach(w => {
      if ((cur + ' ' + w).trim().length > 11) { if (cur) lines.push(cur.trim()); cur = w; }
      else cur = (cur + ' ' + w).trim();
    });
    if (cur) lines.push(cur.trim());
    const initials = words.map(w => w[0]).join('').slice(0, 2).toUpperCase();
    const txt = lines.slice(0, 4).map((l, k) =>
      `<text x="30" y="${470 + k * 30}" font-family="Arial,Helvetica,sans-serif" font-size="24" font-weight="700" fill="#ffffff" opacity="0.94">${l.replace(/&/g,'&amp;')}</text>`).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${pal[0]}"/><stop offset="1" stop-color="${pal[1]}"/></linearGradient>
        <radialGradient id="r" cx="0.7" cy="0.2" r="0.7">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.22"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>
      <rect width="400" height="600" fill="url(#g)"/><rect width="400" height="600" fill="url(#r)"/>
      <circle cx="300" cy="140" r="150" fill="#ffffff" opacity="0.05"/>
      <circle cx="90" cy="300" r="90" fill="#000000" opacity="0.12"/>
      <text x="34" y="110" font-family="Arial,Helvetica,sans-serif" font-size="76" font-weight="800" fill="#ffffff" opacity="0.22">${initials}</text>
      <rect x="30" y="150" width="54" height="4" rx="2" fill="#ffffff" opacity="0.6"/>
      ${txt}
      <text x="30" y="556" font-family="Arial,Helvetica,sans-serif" font-size="13" letter-spacing="2.4" fill="#ffffff" opacity="0.62">${String(type).toUpperCase()}</text>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function demoContent() {
    const c = [
      ['One Piece', 'Anime', 'Un joven pirata con cuerpo de goma persigue el sueño de convertirse en el Rey de los Piratas.', 1999, true],
      ['Attack on Titan', 'Anime', 'La humanidad sobrevive detrás de murallas gigantes acechada por titanes devoradores.', 2013, true],
      ['Solo Leveling', 'Anime', 'El cazador más débil del mundo despierta un poder que le permite subir de nivel sin límites.', 2024, true],
      ['The Witcher', 'Series', 'Un cazador de monstruos mutante busca su lugar en un continente desgarrado por la guerra.', 2019, false],
      ['Demon Slayer', 'Anime', 'Tanjiro se une a los cazadores de demonios para devolverle la humanidad a su hermana.', 2019, false],
      ['Naruto Shippuden', 'Anime', 'Naruto regresa más fuerte para proteger su aldea y cumplir su promesa.', 2007, false],
      ['Jujutsu Kaisen', 'Anime', 'Yuji Itadori se sumerge en el mundo de la hechicería tras sellar una maldición.', 2020, false],
      ['Dragon Ball', 'Películas', 'Goku y sus amigos enfrentan desafíos cada vez más grandes en busca de las esferas del dragón.', 1986, false],
      ['Cortos de Blender', 'Series', 'Cortometrajes de animación libre publicados bajo licencia Creative Commons.', 2020, false],
      ['Interestelar', 'Películas', 'Un grupo de exploradores cruza un agujero de gusano para salvar a la humanidad.', 2014, false],
      ['Breaking Bad', 'Series', 'Un profesor de química se transforma en fabricante de metanfetamina.', 2008, false],
      ['Bluey', 'Infantil', 'Las aventuras de una cachorra de pastor australiano y su familia.', 2018, false],
      ['FIFA Highlights', 'Deportes', 'Los mejores momentos de los torneos de fútbol.', 2024, false],
      ['Elden Ring Gameplay', 'Videojuegos', 'Partidas completas del aclamado RPG de mundo abierto.', 2022, false]
    ];
    return c.map((r, i) => ({
      id: i + 1, title: r[0], type: r[1], description: r[2], year: r[3], featured: r[4],
      cover_url: demoCover(r[0], r[1], i)
    }));
  }
  function demoEpisodes(content) {
    const out = [];
    let id = 1;
    content.forEach(c => {
      const seasons = 1 + (c.id % 3 === 0 ? 1 : 0);
      for (let s = 1; s <= seasons; s++) {
        for (let e = 1; e <= 4; e++) {
          out.push({
            id: id++, content_id: c.id, content_title: c.title, season_no: s, episode_no: e,
            title: `Capítulo ${e}`, video_url: 'assets/videos/demo.mp4',
            duration_seconds: 596
          });
        }
      }
    });
    return out;
  }

  /* ---------------- CARGA ---------------- */
  async function loadSettings() {
    if (state.demo) {
      const saved = LS.get('as_settings', null);
      if (saved) state.settings = Object.assign(state.settings, saved);
      return state.settings;
    }
    const { data, error } = await sb.from('site_settings').select('*').eq('id', 1).maybeSingle();
    if (!error && data) state.settings = Object.assign(state.settings, data);
    return state.settings;
  }

  async function loadContent() {
    if (state.demo) { state.content = demoContent(); state.episodes = demoEpisodes(state.content); return; }
    const [c, e] = await Promise.all([
      sb.from('content').select('*').order('title'),
      sb.from('episodes').select('*').order('season_no').order('episode_no')
    ]);
    state.content = c.data || [];
    state.episodes = e.data || [];
  }

  async function loadUserData() {
    if (state.demo || !state.user) {
      state.watchlist = LS.get(lsKey('watchlist'), []);
      state.progress = LS.get(lsKey('progress'), []);
      state.profiles = LS.get(lsKey('profiles'), []);
      state.profile = LS.get(lsKey('active_profile'), null);
      return;
    }
    const [w, p, pr] = await Promise.all([
      sb.from('watchlist').select('content_id').eq('user_id', state.user.id),
      sb.from('watch_progress').select('*').eq('user_id', state.user.id),
      sb.from('profiles').select('*').order('created_at')
    ]);
    state.watchlist = (w.data || []).map(r => r.content_id);
    state.progress = p.data || [];
    state.profiles = pr.data || [];
    state.profile = LS.get(lsKey('active_profile'), null);
  }

  async function refreshUser() {
    if (!sb) { state.user = null; return null; }
    const { data } = await sb.auth.getUser();
    state.user = data && data.user ? data.user : null;
    state.isAdmin = false;
    if (state.user) {
      const { data: adm } = await sb.from('admin_users').select('user_id').eq('user_id', state.user.id).maybeSingle();
      state.isAdmin = !!adm;
    }
    return state.user;
  }

  /* ---------------- AUTH ---------------- */
  const auth = {
    signIn: async (email, password) => {
      if (!sb) throw new Error('Supabase no está configurado. Editá js/supabase-config.js');
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await refreshUser();
      await loadUserData();
      return data.user;
    },
    signUp: async (email, password) => {
      if (!sb) throw new Error('Supabase no está configurado.');
      const { data, error } = await sb.auth.signUp({ email, password });
      if (error) throw error;
      return data;
    },
    signOut: async () => {
      if (sb) await sb.auth.signOut();
      state.user = null; state.isAdmin = false;
      await loadUserData();
    },
    onChange: (cb) => { if (sb) sb.auth.onAuthStateChange((_e, session) => cb(session)); },
    user: () => state.user
  };

  /* ---------------- MI LISTA ---------------- */
  async function toggleWatchlist(contentId) {
    const has = state.watchlist.includes(contentId);
    if (state.demo || !state.user) {
      state.watchlist = has ? state.watchlist.filter(x => x !== contentId) : [...state.watchlist, contentId];
      LS.set(lsKey('watchlist'), state.watchlist);
    } else if (has) {
      await sb.from('watchlist').delete().eq('user_id', state.user.id).eq('content_id', contentId);
      state.watchlist = state.watchlist.filter(x => x !== contentId);
    } else {
      await sb.from('watchlist').insert({ user_id: state.user.id, content_id: contentId });
      state.watchlist = [...state.watchlist, contentId];
    }
    return !has;
  }

  /* ---------------- PROGRESO ---------------- */
  async function saveProgress(ep, position, duration) {
    if (!ep) return;
    const pct = duration ? position / duration : 0;
    const row = {
      episode_id: ep.id, content_id: ep.content_id,
      position_seconds: Math.floor(position), duration_seconds: Math.floor(duration || 0),
      completed: pct > 0.95, updated_at: new Date().toISOString()
    };
    if (state.demo || !state.user) {
      const list = (LS.get(lsKey('progress'), []).filter(r => r.episode_id !== ep.id));
      list.push(row);
      LS.set(lsKey('progress'), list.slice(-60));
      state.progress = list;
      return;
    }
    await sb.from('watch_progress').upsert(
      Object.assign({ user_id: state.user.id }, row),
      { onConflict: 'user_id,episode_id' }
    );
    const idx = state.progress.findIndex(r => r.episode_id === ep.id);
    if (idx >= 0) state.progress[idx] = row; else state.progress.push(row);
  }

  async function removeProgress(episodeId) {
    if (state.demo || !state.user) {
      state.progress = state.progress.filter(r => r.episode_id !== episodeId);
      LS.set(lsKey('progress'), state.progress);
      return;
    }
    await sb.from('watch_progress').delete().eq('user_id', state.user.id).eq('episode_id', episodeId);
    state.progress = state.progress.filter(r => r.episode_id !== episodeId);
  }

  function progressFor(contentId) {
    const rows = state.progress.filter(r => r.content_id === contentId && !r.completed);
    if (!rows.length) return null;
    return rows.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))[0];
  }
  function episodeById(id) { return state.episodes.find(e => e.id === id) || null; }

  /* ---------------- COMENTARIOS ---------------- */
  async function listComments(contentId) {
    if (state.demo || !sb) return LS.get(`as_comments_${contentId}`, []);
    const { data, error } = await sb.from('comments').select('*')
      .eq('content_id', contentId).order('created_at', { ascending: false }).limit(50);
    if (error) return [];
    return data || [];
  }
  async function addComment(contentId, body) {
    const name = (state.profile && state.profile.name) || (state.user ? state.user.email.split('@')[0] : 'Invitado');
    const row = { content_id: contentId, body: body.slice(0, 1000), author_name: name, created_at: new Date().toISOString() };
    if (state.demo || !state.user) {
      const list = LS.get(`as_comments_${contentId}`, []);
      list.unshift(Object.assign({ id: 'local-' + Date.now() }, row));
      LS.set(`as_comments_${contentId}`, list.slice(0, 50));
      return true;
    }
    const { error } = await sb.from('comments').insert(Object.assign({ user_id: state.user.id }, row));
    if (error) throw error;
    return true;
  }
  async function deleteComment(id) {
    if (state.demo || String(id).startsWith('local-')) return true;
    const { error } = await sb.from('comments').delete().eq('id', id);
    if (error) throw error;
    return true;
  }

  /* ---------------- PERFILES ---------------- */
  async function createProfile(name, isKids) {
    const p = { name: name.slice(0, 20), avatar: name.slice(0, 2).toUpperCase(), is_kids: !!isKids };
    if (state.demo || !state.user) {
      const list = LS.get(lsKey('profiles'), []);
      list.push(Object.assign({ id: 'p' + Date.now() }, p));
      LS.set(lsKey('profiles'), list); state.profiles = list;
      return list[list.length - 1];
    }
    const { data, error } = await sb.from('profiles').insert(Object.assign({ user_id: state.user.id }, p)).select().single();
    if (error) throw error;
    state.profiles.push(data);
    return data;
  }
  async function setActiveProfile(p) {
    state.profile = p;
    LS.set(lsKey('active_profile'), p);
  }

  /* ---------------- STORAGE ---------------- */
  async function uploadFile(bucket, file, onProgress) {
    if (!sb) throw new Error('Supabase no está configurado: no se pueden subir archivos.');
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase();
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    // Subida clásica (con progreso manual vía XHR no es posible con el SDK v2 simple)
    if (onProgress) onProgress(10);
    const { error } = await sb.storage.from(bucket).upload(path, file, { cacheControl: '31536000', upsert: false });
    if (onProgress) onProgress(100);
    if (error) throw error;
    const { data } = sb.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  }

  window.AS = {
    cfg, sb, state, auth, LS, uid,
    get demo() { return state.demo; },
    loadSettings, loadContent, loadUserData, refreshUser,
    toggleWatchlist, saveProgress, removeProgress, progressFor, episodeById,
    listComments, addComment, deleteComment,
    createProfile, setActiveProfile, uploadFile,
    /* helpers de administración (usan RLS) */
    admin: {
      async saveSettings(patch) {
        if (state.demo) { LS.set('as_settings', Object.assign(LS.get('as_settings', {}), patch)); return true; }
        const { error } = await sb.from('site_settings').update(Object.assign({ updated_at: new Date().toISOString() }, patch)).eq('id', 1);
        if (error) throw error;
        Object.assign(state.settings, patch);
        return true;
      },
      async saveContent(row) {
        if (state.demo) throw new Error('Modo demo: configurá Supabase para guardar.');
        const payload = {
          title: row.title, type: row.type, description: row.description || null,
          cover_url: row.cover_url || null, year: row.year ? Number(row.year) : null,
          featured: !!row.featured, backdrop_url: row.backdrop_url || null, trailer_url: row.trailer_url || null,
          updated_at: new Date().toISOString()
        };
        if (row.id) {
          const { error } = await sb.from('content').update(payload).eq('id', row.id);
          if (error) throw error;
        } else {
          const { error } = await sb.from('content').insert(payload);
          if (error) throw error;
        }
        return true;
      },
      async deleteContent(id) {
        const { error } = await sb.from('content').delete().eq('id', id);
        if (error) throw error;
        return true;
      },
      async saveEpisode(row) {
        const payload = {
          content_id: Number(row.content_id), content_title: row.content_title,
          season_no: Number(row.season_no) || 1, episode_no: Number(row.episode_no),
          title: row.title || null, video_url: row.video_url || null,
          duration_seconds: row.duration_seconds ? Number(row.duration_seconds) : null
        };
        if (row.id) {
          const { error } = await sb.from('episodes').update(payload).eq('id', row.id);
          if (error) throw error;
        } else {
          const { error } = await sb.from('episodes').insert(payload);
          if (error) throw error;
        }
        return true;
      },
      async deleteEpisode(id) {
        const { error } = await sb.from('episodes').delete().eq('id', id);
        if (error) throw error;
        return true;
      }
    }
  };
})();
