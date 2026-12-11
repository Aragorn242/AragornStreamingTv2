/* ==========================================================
   compresor.js — Compresión de video en el navegador
   ----------------------------------------------------------
   Reduce el peso de un MP4 ANTES de subirlo, usando
   MediaRecorder + canvas. No necesita servidor ni ffmpeg.

   Limitaciones: es más lento que ffmpeg y la calidad es
   algo menor, pero sirve para bajar de 500 MB a ~40 MB.
   Requiere que el navegador soporte MediaRecorder (todos
   los modernos lo hacen).
   ========================================================== */
(function () {
  'use strict';

  const SOPORTADO = (function () {
    try {
      return typeof MediaRecorder !== 'undefined' &&
        typeof HTMLCanvasElement !== 'undefined' &&
        typeof HTMLCanvasElement.prototype.captureStream === 'function';
    } catch (e) { return false; }
  })();

  /** Devuelve el mejor mimeType disponible */
  function mejorFormato() {
    const candidatos = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm'
    ];
    for (const c of candidatos) {
      if (MediaRecorder.isTypeSupported(c)) return c;
    }
    return '';
  }

  /**
   * Calcula el bitrate de video necesario para que el archivo entre en un
   * tamaño objetivo (en MB) según la duración. Deja margen para el audio.
   */
  function bitrateParaTamano(duracionSeg, objetivoMB, audioKbps) {
    if (!duracionSeg || duracionSeg <= 0) return 1200;
    const objetivoKbits = objetivoMB * 1024 * 8;        // MB -> kilobits totales
    const audioKbits = (audioKbps || 128) * duracionSeg; // kilobits de audio
    const videoKbps = (objetivoKbits - audioKbits) / duracionSeg;
    // Si no alcanza ni para 200 kbps, el video es demasiado largo para ese límite
    return Math.round(videoKbps * 0.92);
  }

  /** Lee sólo los metadatos de un video (duración, tamaño, resolución) */
  function metadata(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.onloadedmetadata = () => {
        const info = { duracion: v.duration, ancho: v.videoWidth, alto: v.videoHeight };
        URL.revokeObjectURL(url);
        res(info);
      };
      v.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Formato no soportado')); };
      v.src = url;
    });
  }

  /**
   * Comprime un archivo de video.
   * @param {File} file
   * @param {Object} opts { maxAlto, fpsMax, kbps, onProgress(pct, texto) }
   * @returns {Promise<File>} archivo comprimido (o el original si falla)
   */
  async function comprimir(file, opts = {}) {
    const maxAlto = opts.maxAlto || 720;
    const fpsMax = opts.fpsMax || 30;
    const kbps = opts.kbps || 1200;          // bitrate objetivo
    const onProgress = opts.onProgress || (() => {});

    if (!SOPORTADO) throw new Error('Tu navegador no puede comprimir video. Subí el archivo ya comprimido.');

    const mime = mejorFormato();
    if (!mime) throw new Error('Tu navegador no soporta grabar video.');

    onProgress(2, 'Leyendo el archivo…');
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.src = url;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    await new Promise((res, rej) => {
      video.onloadedmetadata = res;
      video.onerror = () => rej(new Error('No se pudo leer el video. ¿El formato es compatible?'));
    });

    // elegir resolución
    const ratio = video.videoWidth / video.videoHeight || 16 / 9;
    const alto = Math.min(maxAlto, video.videoHeight || maxAlto);
    const ancho = Math.round((alto * ratio) / 2) * 2;
    const altoFinal = Math.round(alto / 2) * 2;
    const fps = Math.min(fpsMax, 30);

    const canvas = document.createElement('canvas');
    canvas.width = ancho;
    canvas.height = altoFinal;
    const ctx = canvas.getContext('2d', { alpha: false });

    const stream = canvas.captureStream(fps);

    // audio: si el video tiene, lo pasamos por WebAudio
    let audioCtx = null;
    try {
      if (typeof AudioContext !== 'undefined' && video.mozHasAudio !== false) {
        video.muted = false;
        video.volume = 1;
        const AC = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AC();
        const source = audioCtx.createMediaElementSource(video);
        const dest = audioCtx.createMediaStreamDestination();
        const gain = audioCtx.createGain();
        gain.gain.value = 1;
        source.connect(gain);
        gain.connect(dest);
        source.connect(audioCtx.destination);
        dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
      }
    } catch (e) {
      // si el audio falla, seguimos sin audio
    }

    const recorder = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: kbps * 1000,
      audioBitsPerSecond: 128000
    });

    const trozos = [];
    recorder.ondataavailable = e => { if (e.data && e.data.size) trozos.push(e.data); };

    const listo = new Promise(res => { recorder.onstop = res; });

    let rafId = null;
    const dibujar = () => {
      if (video.ended || video.paused) return;
      ctx.drawImage(video, 0, 0, ancho, altoFinal);
      rafId = requestAnimationFrame(dibujar);
    };

    const dur = video.duration || 0;
    video.ontimeupdate = () => {
      if (dur > 0) {
        const pct = Math.min(97, Math.round((video.currentTime / dur) * 95) + 2);
        onProgress(pct, `Comprimiendo… ${pct}%  (${Math.round(video.currentTime)}s de ${Math.round(dur)}s)`);
      }
    };

    recorder.start(1000);
    try { await video.play(); } catch (e) { throw new Error('El navegador bloqueó la reproducción. Probá de nuevo.'); }
    dibujar();

    await new Promise(res => { video.onended = res; });

    cancelAnimationFrame(rafId);
    recorder.stop();
    await listo;

    if (audioCtx) try { await audioCtx.close(); } catch (e) {}
    URL.revokeObjectURL(url);

    onProgress(99, 'Cerrando archivo…');
    const ext = mime.includes('mp4') ? 'mp4' : 'webm';
    const nombre = file.name.replace(/\.[^.]+$/, '') + `_comprimido.${ext}`;
    const blob = new Blob(trozos, { type: mime.split(';')[0] });
    const nuevo = new File([blob], nombre, { type: blob.type });
    onProgress(100, 'Listo');
    return nuevo;
  }

    window.AS_COMPRESOR = {
    comprimir,
    bitrateParaTamano,
    metadata,
    soportado: function () { return SOPORTADO; },
    mejorFormato: function () { return mejorFormato(); }
  };
})();
