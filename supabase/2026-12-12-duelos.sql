-- PacketPath · duelos a prueba de trampas (2026-12-12)
-- Cada jugador solo puede poner SU resultado, una sola vez, y nadie cambia los datos del duelo.
create or replace function public.duels_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if new.a <> old.a or new.b <> old.b or new.seed <> old.seed or new.zone <> old.zone
     or new.a_name is distinct from old.a_name or new.b_name is distinct from old.b_name
     or new.created_at <> old.created_at then
    raise exception 'No se pueden cambiar los datos del duelo.';
  end if;
  if auth.uid() = old.a then
    if new.b_score is distinct from old.b_score or new.b_ms is distinct from old.b_ms or new.done_at is distinct from old.done_at then
      raise exception 'Solo puedes guardar tu propio resultado.';
    end if;
    if old.a_score is not null and (new.a_score is distinct from old.a_score or new.a_ms is distinct from old.a_ms) then
      raise exception 'Tu resultado ya estaba guardado.';
    end if;
  elsif auth.uid() = old.b then
    if new.a_score is distinct from old.a_score or new.a_ms is distinct from old.a_ms then
      raise exception 'Solo puedes guardar tu propio resultado.';
    end if;
    if old.b_score is not null and (new.b_score is distinct from old.b_score or new.b_ms is distinct from old.b_ms or new.done_at is distinct from old.done_at) then
      raise exception 'Tu resultado ya estaba guardado.';
    end if;
  else
    raise exception 'Este duelo no es tuyo.';
  end if;
  if coalesce(new.a_score,0) not between 0 and 1000 or coalesce(new.b_score,0) not between 0 and 1000
     or coalesce(new.a_ms,0) not between 0 and 3600000 or coalesce(new.b_ms,0) not between 0 and 3600000 then
    raise exception 'Resultado fuera de rango.';
  end if;
  return new;
end $$;
revoke all on function public.duels_guard() from public, anon, authenticated;
drop trigger if exists duels_guard on public.duels;
create trigger duels_guard before update on public.duels for each row execute function public.duels_guard();
