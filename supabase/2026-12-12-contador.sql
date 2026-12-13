-- PacketPath · contador público de actividad para la portada (2026-12-12)
-- Solo devuelve tres totales; nunca nombres, correos ni datos de un alumno.
create or replace function public.public_stats() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'alumnos', (select count(*) from public.progress),
    'activos', (select count(*) from public.progress where updated_at > now() - interval '7 days'),
    'certs',   (select coalesce(sum(certs), 0) from public.ranking)
  );
$$;
revoke all on function public.public_stats() from public;
grant execute on function public.public_stats() to anon, authenticated;
