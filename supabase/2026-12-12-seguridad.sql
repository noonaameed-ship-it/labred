-- PacketPath · endurecimiento 2026-12-12
-- Límite anti-spam para el formulario de escuelas y empresas (tabla leads, la única que acepta escritura sin cuenta).
create or replace function public.leads_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.leads where created_at > now() - interval '10 minutes') >= 20 then
    raise exception 'Demasiados mensajes en este momento. Intenta más tarde.';
  end if;
  if exists (select 1 from public.leads where lower(contact) = lower(new.contact) and created_at > now() - interval '1 day') then
    raise exception 'Ya recibimos un mensaje con ese contacto hoy.';
  end if;
  return new;
end $$;
revoke all on function public.leads_guard() from public, anon, authenticated;
drop trigger if exists leads_guard on public.leads;
create trigger leads_guard before insert on public.leads for each row execute function public.leads_guard();
