-- ============================================================
-- BLINDAJE (recomendado): revisar y cerrar la puerta
-- de los registros publicos.
-- ============================================================

-- 1) Ver quien es admin (para confirmar que quedaste anotada)
select u.email, a.user_id, a.created_at
from public.admin_users a
join auth.users u on u.id = a.user_id;

-- 2) Ver todos los usuarios registrados (para detectar intrusos)
select id, email, created_at, email_confirmed_at
from auth.users
order by created_at desc;
