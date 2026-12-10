/* ==========================================================
   supabase-config.js — CONFIGURACIÓN
   ----------------------------------------------------------
   Clave publishable ya cargada.
   Proyecto: Aragorn242's Project (jouwbldiswtpkbpnpdsl)
   URL y clave publicable ya configuradas y verificadas.
   NO pongas nunca la clave secreta (sb_secret_... / service_role):
   esa clave da acceso TOTAL a la base y nunca debe ir en el navegador.
   ========================================================== */
window.AS_CONFIG = {
  SUPABASE_URL: 'https://jouwbldiswtpkbpnpdsl.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_N2H_q3o6C1QFrvjuLYNDgw_hQqrhGIw',

  // Buckets de Storage
  BUCKET_IMAGES: 'images',
  BUCKET_VIDEOS: 'videos',

  // Límites de subida
  MAX_IMAGE_MB: 10,
  MAX_VIDEO_MB: 500,

  // Nombre que se muestra mientras carga
  FALLBACK_NAME: 'AragornStreamingTV'
};
