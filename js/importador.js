/* ==========================================================
   importador.js — Importa series desde plantillas HTML
   ----------------------------------------------------------
   Lee el HTML de plantillas tipo "TMDB Movies" / Blogspot
   (con [stt/Serie], .bs-title, .caps-grid, option-1-url, etc.)
   y devuelve un objeto listo para guardar en Supabase.
   ========================================================== */
(function () {
  'use strict';

  const TIPO_MAP = {
    'serie': 'Series', 'series': 'Series',
    'pelicula': 'Películas', 'película': 'Películas', 'peliculas': 'Películas', 'movie': 'Películas',
    'anime': 'Anime',
    'documental': 'Series',
    'infantil': 'Infantil',
    'videojuego': 'Videojuegos',
    'deporte': 'Deportes'
  };

  /** "24m" -> 1440  ·  "1h 5m" -> 3900  ·  "1:05:00" -> 3900 */
  function parseDuracion(txt) {
    if (!txt) return null;
    const t = String(txt).trim().toLowerCase();
    let h = 0, m = 0, s = 0, ok = false;
    const mh = t.match(/(\d+)\s*h/); if (mh) { h = +mh[1]; ok = true; }
    const mm = t.match(/(\d+)\s*m(?!s)/); if (mm) { m = +mm[1]; ok = true; }
    const ms = t.match(/(\d+)\s*s/); if (ms) { s = +ms[1]; ok = true; }
    if (!ok) {
      const hm = t.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
      if (hm) { h = +(hm[1] || 0); m = +hm[2]; s = +hm[3]; ok = true; }
    }
    if (!ok) { const solo = t.match(/^(\d+)$/); if (solo) { m = +solo[1]; ok = true; } }
    return ok ? h * 3600 + m * 60 + s : null;
  }

  /** "1 - Ryomen Sukuna" -> {no:1, titulo:'Ryomen Sukuna'} */
  function parseTituloCapitulo(txt, indice) {
    const t = String(txt || '').trim();
    const m = t.match(/^\s*(\d{1,4})\s*[-–—.:)]\s*(.+)$/);
    if (m) return { no: +m[1], titulo: m[2].trim() };
    const solo = t.match(/^\s*(\d{1,4})\s*$/);
    if (solo) return { no: +solo[1], titulo: '' };
    return { no: indice, titulo: t };
  }

  /** Lee los metadatos de los comentarios tipo:
   *  <!-- TITULO DE LA ENTRADA: X  /  ETIQUETAS: a,b  /  IMAGEN DE FONDO: url --> */
  function parseComentarios(html) {
    const out = {};
    const txt = html.replace(/<div[\s\S]*$/i, ''); // solo la cabecera
    let m = txt.match(/T[IÍ]TULO\s+DE\s+LA\s+ENTRADA\s*:\s*([^\n<]+)/i);
    if (m) out.titulo = m[1].trim();
    m = txt.match(/ETIQUETAS\s+DE\s+LA\s+ENTRADA\s*:\s*([^\n<]+)/i);
    if (m) out.etiquetas = m[1].trim();
    m = txt.match(/IMAGEN\s+DE\s+FONDO\s*:\s*(https?:\/\/[^\s<]+)/i);
    if (m) out.fondo = m[1].trim();
    m = html.match(/\[stt\/([^\]]+)\]/i);
    if (m) out.tipo = m[1].trim();
    m = html.match(/\[sc\/([\d.]+)\]/i);
    if (m) out.score = parseFloat(m[1]);
    return out;
  }

  function limpiar(s) {
    return String(s || '').replace(/\s+/g, ' ').trim();
  }

  /**
   * Analiza el HTML pegado.
   * @returns {{ok:boolean, error?:string, datos?:object}}
   */
  function analizar(html) {
    if (!html || !html.trim()) return { ok: false, error: 'Pegá el HTML de la entrada.' };

    const doc = new DOMParser().parseFromString(html, 'text/html');
    const com = parseComentarios(html);

    // --- título ---
    let titulo = limpiar((doc.querySelector('.bs-title') || {}).textContent) || com.titulo || '';
    titulo = titulo.replace(/\s*-\s*\d{4}\s*$/, '').trim(); // quitar el año del final
    if (!titulo) {
      const h1 = doc.querySelector('h1[class*="tit"]') || doc.querySelector('h1');
      titulo = limpiar(h1 && h1.textContent);
    }
    if (!titulo) return { ok: false, error: 'No encontré el título (.bs-title). ¿Pegaste el HTML completo?' };

    // --- año ---
    let anio = null;
    const eti = Array.from(doc.querySelectorAll('.Eti li')).map(li => limpiar(li.textContent));
    for (const e of eti) { const m = e.match(/^(19|20)\d{2}$/); if (m) { anio = +e; break; } }
    if (!anio) { const m = (com.titulo || '').match(/\b(19|20)\d{2}\b/); if (m) anio = +m[0]; }
    if (!anio) { const m = html.match(/\[year\/(\d{4})\]/i); if (m) anio = +m[1]; }

    // --- tipo ---
    let tipoRaw = com.tipo || limpiar((doc.querySelector('.Eti li.pel') || {}).textContent) || 'Serie';
    tipoRaw = tipoRaw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const tipo = TIPO_MAP[tipoRaw] || 'Series';

    // --- imágenes ---
    const posterEl = doc.querySelector('.poster img');
    let cover = posterEl ? (posterEl.getAttribute('src') || '') : '';
    cover = cover.replace(/\/\/+/g, '/').replace('https:/', 'https://');

    let fondo = com.fondo || '';
    const bg = doc.querySelector('.player-bg');
    if (!fondo && bg) {
      const st = bg.getAttribute('style') || '';
      const m = st.match(/url\(['"]?([^'")]+)['"]?\)/);
      if (m) fondo = m[1];
    }

    // --- sinopsis ---
    const sinEl = doc.querySelector('.sinopsis') || doc.querySelector('.header-title-info_sub');
    const sinopsis = limpiar(sinEl && sinEl.textContent);

    // --- géneros ---
    let generos = [];
    const genEl = doc.querySelector('.genero');
    if (genEl) {
      generos = limpiar(genEl.textContent).split(',').map(g => g.trim()).filter(Boolean);
    }
    if (!generos.length && com.etiquetas) {
      generos = com.etiquetas.split(',').map(g => g.trim()).filter(Boolean);
    }

    // --- puntaje ---
    let score = com.score || null;
    const pct = doc.querySelector('.porcentajes span');
    if (pct) {
      const m = limpiar(pct.textContent).match(/([\d.]+)\s*%/);
      if (m) score = Math.round((parseFloat(m[1]) / 10) * 10) / 10;  // 94.3% -> 9.4
    }

    // --- trailer ---
    let trailer = '';
    Array.from(doc.querySelectorAll('a[href]')).some(a => {
      const h = a.getAttribute('href') || '';
      if (/youtube\.com\/watch|youtu\.be\//i.test(h)) { trailer = h; return true; }
      return false;
    });

    // --- temporadas y capítulos ---
    const temporadas = [];
    const vistas = new Set();

    // cada <ul class="caps-grid" id="season-N">
    const listas = doc.querySelectorAll('#temps ul, ul.caps-grid, ul[class*="animation"]');
    listas.forEach((ul, idxUl) => {
      let temporada = 1;
      const mId = (ul.getAttribute('id') || '').match(/season[-_]?(\d+)/i);
      if (mId) temporada = +mId[1];
      else {
        const prev = ul.previousElementSibling;
        if (prev) {
          const sel = prev.querySelector && prev.querySelector('option[selected], option');
          const mSel = sel && (sel.getAttribute('value') || sel.textContent).match(/(\d+)/);
          if (mSel) temporada = +mSel[1];
        }
      }
      if (!vistas.has(temporada)) { vistas.add(temporada); }

      const eps = [];
      ul.querySelectorAll('a.episode, li a[class*="episode"]').forEach((a, i) => {
        const h4 = a.querySelector('.episode__info__title, h4');
        const dur = a.querySelector('.episode__info__duration, [class*="duration"]');
        const img = a.querySelector('.episode__img img, img');

        const { no, titulo: titCap } = parseTituloCapitulo(h4 && h4.textContent, i + 1);

        // servidores: option-N-url / option-N-lang / option-N-server
        const servidores = [];
        for (let n = 1; n <= 8; n++) {
          const u = a.getAttribute('option-' + n + '-url');
          if (u && u.trim()) {
            servidores.push({
              url: u.trim(),
              idioma: a.getAttribute('option-' + n + '-lang') || '',
              server: a.getAttribute('option-' + n + '-server') || ''
            });
          }
        }

        eps.push({
          season_no: temporada,
          episode_no: no,
          title: titCap || null,
          duration_seconds: parseDuracion(dur && dur.textContent),
          thumb: img ? (img.getAttribute('src') || img.getAttribute('data-src') || '') : '',
          servers: servidores,
          video_url: servidores.length ? servidores[0].url : null
        });
      });

      if (eps.length) temporadas.push({ numero: temporada, episodios: eps });
    });

    // fallback: sin ul, buscar directamente los .episode
    if (!temporadas.length) {
      const eps = [];
      doc.querySelectorAll('a.episode').forEach((a, i) => {
        const h4 = a.querySelector('.episode__info__title, h4');
        const dur = a.querySelector('.episode__info__duration');
        const { no, titulo: t } = parseTituloCapitulo(h4 && h4.textContent, i + 1);
        let url = a.getAttribute('option-1-url') || null;
        eps.push({
          season_no: 1, episode_no: no, title: t || null,
          duration_seconds: parseDuracion(dur && dur.textContent),
          thumb: '', servers: url ? [{ url, idioma: '', server: '' }] : [], video_url: url
        });
      });
      if (eps.length) temporadas.push({ numero: 1, episodios: eps });
    }

    // opciones del selector de temporadas (para saber cuántas hay)
    const selectTemp = doc.querySelectorAll('#select-season option');
    const totalTemporadas = selectTemp.length || temporadas.length || 1;

    // conteo final
    const totalEps = temporadas.reduce((n, t) => n + t.episodios.length, 0);
    const conVideo = temporadas.reduce((n, t) => n + t.episodios.filter(e => e.video_url).length, 0);

    if (!totalEps) {
      return { ok: false, error: 'Encontré el título pero ningún capítulo (a.episode). Revisá que el HTML esté completo.' };
    }

    return {
      ok: true,
      datos: {
        title: titulo,
        type: tipo,
        year: anio,
        description: sinopsis || null,
        cover_url: cover || null,
        backdrop_url: fondo || null,
        trailer_url: trailer || null,
        featured: false,
        generos,
        score,
        temporadas_declaradas: totalTemporadas,
        total_episodios: totalEps,
        episodios_con_video: conVideo,
        temporadas
      }
    };
  }

  window.AS_IMPORTADOR = { analizar, parseDuracion, parseTituloCapitulo };
})();
