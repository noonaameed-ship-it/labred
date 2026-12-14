-- Cambia el nombre de una alumna en todos lados (cuenta, avance, ranking, duelos, comunidad, testimonios).
-- Si encuentra 0 o más de 1 alumna con ese nombre, se detiene sin cambiar nada.
do $$
declare uid uuid; n int; nuevo text := 'Itati Eslaydi Martínez Zamarrón';
begin
  select count(distinct u.id) into n from auth.users u left join public.progress p on p.user_id = u.id
   where (coalesce(u.raw_user_meta_data->>'name','') || ' ' || coalesce(p.name,'')) ilike '%itat%zamarr%';
  if n <> 1 then raise exception 'Encontré % alumnas con ese nombre; no cambié nada.', n; end if;
  select u.id into uid from auth.users u left join public.progress p on p.user_id = u.id
   where (coalesce(u.raw_user_meta_data->>'name','') || ' ' || coalesce(p.name,'')) ilike '%itat%zamarr%' limit 1;
  update auth.users set raw_user_meta_data = coalesce(raw_user_meta_data,'{}'::jsonb) || jsonb_build_object('name', nuevo) where id = uid;
  update public.progress set name = nuevo where user_id = uid;
  update public.ranking set name = nuevo where user_id = uid;
  alter table public.duels disable trigger duels_guard;
  alter table public.community_posts disable trigger community_posts_guard;
  alter table public.community_replies disable trigger community_replies_guard;
  update public.duels set a_name = nuevo where a = uid;
  update public.duels set b_name = nuevo where b = uid;
  update public.community_posts set author = nuevo where user_id = uid;
  update public.community_replies set author = nuevo where user_id = uid;
  alter table public.duels enable trigger duels_guard;
  alter table public.community_posts enable trigger community_posts_guard;
  alter table public.community_replies enable trigger community_replies_guard;
  update public.testimonials set name = nuevo where user_id = uid;
  raise notice 'Listo: nombre cambiado para %', uid;
end $$;
select u.email, u.raw_user_meta_data->>'name' as cuenta, p.name as avance, k.name as ranking
  from auth.users u left join public.progress p on p.user_id = u.id left join public.ranking k on k.user_id = u.id
 where u.raw_user_meta_data->>'name' = 'Itati Eslaydi Martínez Zamarrón';
