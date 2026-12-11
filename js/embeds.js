/* ==========================================================
   embeds.js — Detecta plataformas de video y genera el embed
   ----------------------------------------------------------
   Acepta:
   - Archivos directos: .mp4 .webm .ogg .m4v .mov .mkv
   - Plataformas con reproductor embebible (iframe)
   ========================================================== */
(function () {
  'use strict';

  // Plataformas que permiten <iframe> y su conversión a URL de embed.
  // El orden importa: se prueba de arriba a abajo.
  const PROVIDERS = [
    {
      id: 'youtube', name: 'YouTube', color: '#ff0000',
      match: /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{6,20})/i,
      embed: (m) => `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&modestbranding=1&playsinline=1`,
      note: 'Solo videos propios o con permiso del autor.'
    },
    {
      id: 'vimeo', name: 'Vimeo', color: '#1ab7ea',
      match: /vimeo\.com\/(?:video\/)?(\d{6,12})/i,
      embed: (m) => `https://player.vimeo.com/video/${m[1]}?dnt=1&playsinline=1`
    },
    {
      id: 'dailymotion', name: 'Dailymotion', color: '#0066dc',
      match: /dailymotion\.com\/(?:video\/|embed\/video\/)([a-z0-9]{6,10})/i,
      embed: (m) => `https://www.dailymotion.com/embed/video/${m[1]}?queue-autoplay-next=0`
    },
    {
      id: 'archive', name: 'Internet Archive', color: '#3d8bcd',
      match: /archive\.org\/(?:details|embed)\/([^/?#]+)/i,
      embed: (m) => `https://archive.org/embed/${m[1]}`,
      note: 'Buen lugar para material de dominio público.'
    },
    {
      id: 'streamable', name: 'Streamable', color: '#0f8fff',
      match: /streamable\.com\/(?:e\/|o\/)?([a-z0-9]{4,10})/i,
      embed: (m) => `https://streamable.com/e/${m[1]}`
    },
    {
      id: 'twitch', name: 'Twitch', color: '#9146ff',
      match: /twitch\.tv\/(?:videos\/(\d{6,12})|([a-z0-9_]{3,25}))/i,
      embed: (m, url) => {
        const parent = location.hostname || 'localhost';
        return m[1]
          ? `https://player.twitch.tv/?video=${m[1]}&parent=${parent}&autoplay=false`
          : `https://player.twitch.tv/?channel=${m[2]}&parent=${parent}&autoplay=false`;
      },
      note: 'Requiere que el dominio coincida; probalo publicado.'
    },
    {
      id: 'odysee', name: 'Odysee', color: '#ef1970',
      match: /odysee\.com\/(?:@[^/]+\/)?([^/?#]+)/i,
      embed: (m) => `https://odysee.com/$/embed/${m[1]}`
    },
    {
      id: 'rumble', name: 'Rumble', color: '#85c742',
      match: /rumble\.com\/(?:embed\/)?([a-z0-9-]{4,20})/i,
      embed: (m) => `https://rumble.com/embed/${m[1]}/`
    },
    {
      id: 'bunny', name: 'Bunny Stream', color: '#f96b00',
      match: /iframe\.mediadelivery\.net\/embed\/(\d+)\/([A-Za-z0-9-]+)/i,
      embed: (m) => `https://iframe.mediadelivery.net/embed/${m[1]}/${m[2]}`,
      note: 'Servicio pago, sin límite de ancho de banda.'
    },
    {
      id: 'cloudflare', name: 'Cloudflare Stream', color: '#f38020',
      match: /customer-[a-z0-9]+\.cloudflarestream\.com\/([a-z0-9]+)\/?(?:iframe|watch)?/i,
      embed: (m, url) => url.replace(/\/?(?:watch|iframe)?\/?(\?.*)?$/, '/iframe')
    },
    {
      id: 'facebook', name: 'Facebook', color: '#1877f2',
      match: /facebook\.com\/.+/i,
      embed: (m, url) => `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`,
      note: 'Puede fallar si el video es privado.'
    },
    {
      id: 'tiktok', name: 'TikTok', color: '#000000',
      match: /tiktok\.com\/.*(?:video\/|v\/)(\d{8,25})/i,
      embed: (m) => `https://www.tiktok.com/player/v1/${m[1]}`,
      note: 'Vertical, se ve con barras.'
    },
    {
      id: 'drive', name: 'Google Drive', color: '#0f9d58',
      match: /drive\.google\.com\/(?:file\/d\/|open\?id=)([A-Za-z0-9_-]{20,})/i,
      embed: (m) => `https://drive.google.com/file/d/${m[1]}/preview`,
      note: 'El archivo debe estar compartido como "cualquiera con el enlace".'
    }
  ];

  const FILE_RE = /\.(mp4|webm|ogg|ogv|m4v|mov|mkv)(\?.*)?$/i;

  // Alojamientos gratuitos que sirven el archivo tal cual (sin recodificar)
  const HOSTS_GRATIS = [
    { re: /^https:\/\/github\.com\/[^/]+\/[^/]+\/releases\/download\//i,
      nombre: 'GitHub Releases', nota: 'hasta 2 GB por archivo, sin límite de tráfico' },
    { re: /^https:\/\/raw\.githubusercontent\.com\//i,
      nombre: 'GitHub (raw)', nota: 'máximo 100 MB; para archivos chicos' },
    { re: /^https:\/\/archive\.org\/download\//i,
      nombre: 'Internet Archive', nota: 'gratis y sin límite práctico (solo contenido libre)' },
    { re: /^https:\/\/objects\.githubusercontent\.com\//i,
      nombre: 'GitHub CDN', nota: 'asset de un release' },
    { re: /^https:\/\/files\.catbox\.moe\//i,
      nombre: 'Catbox', nota: 'hasta 200 MB, gratis, sin garantías' },
    { re: /^https:\/\/litterbox\.catbox\.moe\//i,
      nombre: 'Litterbox', nota: 'temporal: el archivo se borra solo' }
  ];

  /**
   * Analiza una URL de video.
   * @returns {{kind:'file'|'iframe'|'none', src:string, provider:object|null, name:string}}
   */
  function parse(url) {
    const raw = String(url || '').trim();
    if (!raw) return { kind: 'none', src: '', provider: null, name: '' };

    // 0) alojamientos gratuitos que sirven el archivo directo
    for (const h of HOSTS_GRATIS) {
      if (h.re.test(raw)) {
        return { kind: 'file', src: raw, provider: null, name: h.nombre, gratis: true, nota: h.nota };
      }
    }

    // 1) archivo directo
    if (FILE_RE.test(raw) || /^data:video\//i.test(raw) || raw.startsWith('assets/')) {
      return { kind: 'file', src: raw, provider: null, name: 'Archivo directo' };
    }

    // 2) plataformas
    for (const p of PROVIDERS) {
      const m = raw.match(p.match);
      if (m) return { kind: 'iframe', src: p.embed(m, raw), provider: p, name: p.name };
    }

    // 3) URL sin extensión: puede ser un MP4 servido sin extensión.
    //    Lo dejamos como archivo directo para no romper lo que ya funcionaba.
    if (/^https?:\/\//i.test(raw)) {
      return { kind: 'file', src: raw, provider: null, name: 'URL directa' };
    }
    return { kind: 'none', src: '', provider: null, name: '' };
  }

  /** Lista legible para el panel */
  const SUPPORTED = PROVIDERS.map(p => ({ id: p.id, name: p.name, note: p.note || '' }));

  window.AS_EMBEDS = { parse, SUPPORTED, PROVIDERS };
})();
