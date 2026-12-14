-- PacketPath · tabla de solicitudes de intento extra (faltaba en la base) · 2026-12-14
create table if not exists public.cert_requests (
  id bigint generated always as identity primary key,
  student_id uuid not null references auth.users(id) on delete cascade,
  module text not null check (char_length(module) <= 20),
  reason text not null check (char_length(reason) between 10 and 2000),
  status text not null default 'pendiente' check (status in ('pendiente','aprobada','rechazada')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
alter table public.cert_requests enable row level security;
drop policy if exists "solicitudes: alumno crea" on public.cert_requests;
drop policy if exists "solicitudes: alumno ve las suyas" on public.cert_requests;
drop policy if exists "solicitudes: instructor ve todas" on public.cert_requests;
drop policy if exists "solicitudes: instructor decide" on public.cert_requests;
create policy "solicitudes: alumno crea" on public.cert_requests for insert to authenticated with check (student_id = auth.uid() and status = 'pendiente');
create policy "solicitudes: alumno ve las suyas" on public.cert_requests for select to authenticated using (student_id = auth.uid());
create policy "solicitudes: instructor ve todas" on public.cert_requests for select to authenticated using (public.is_admin());
create policy "solicitudes: instructor decide" on public.cert_requests for update to authenticated using (public.is_admin()) with check (public.is_admin());
-- Una sola solicitud pendiente por alumno y certificación (evita spam)
create unique index if not exists cert_requests_una_pendiente on public.cert_requests (student_id, module) where status = 'pendiente';
grant select, insert on public.cert_requests to authenticated;
grant update (status, decided_at) on public.cert_requests to authenticated;
notify pgrst, 'reload schema';
