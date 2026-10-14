-- Notificaciones activadas por defecto para todos los usuarios (nuevos y existentes)
-- y correo de bienvenida al crear la cuenta.

-- 1) Usuarios existentes sin fila de suscripción: se crea activada.
insert into public.newsletter_subscriptions
  (user_id, email, enabled, event_notices, new_activities, new_gallery, reminders)
select p.id, u.email, true, true, true, true, true
from public.profiles p
join auth.users u on u.id = p.id
where not exists (select 1 from public.newsletter_subscriptions s where s.user_id = p.id);

-- 2) Todos activados.
update public.newsletter_subscriptions
  set enabled = true, event_notices = true, new_activities = true, new_gallery = true, reminders = true;

-- 3) Alta de usuario: perfil + suscripción activada + correo de bienvenida encolado.
create or replace function public.handle_new_user() returns trigger
    language plpgsql security definer
    set search_path to 'public'
    as $$
begin
  insert into public.profiles (id, name, surname, city)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    coalesce(new.raw_user_meta_data->>'surname', ''),
    coalesce(new.raw_user_meta_data->>'city', '')
  )
  on conflict (id) do nothing;

  insert into public.newsletter_subscriptions
    (user_id, email, enabled, event_notices, new_activities, new_gallery, reminders)
  values (new.id, new.email, true, true, true, true, true)
  on conflict (user_id) do nothing;

  insert into public.email_queue (to_email, subject, html)
  values (
    new.email,
    '¡Bienvenido/a a Villa de Ciria!',
    '<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937">'
    || '<h2 style="margin:0 0 8px">¡Bienvenido/a a Villa de Ciria!</h2>'
    || '<p>Gracias por registrarte. Ya puedes ver y crear eventos, apuntarte a la lotería, '
    || 'compartir fotos, hablar en el chat de la comunidad y mucho más.</p>'
    || '<p>Te avisaremos de lo que pasa en el pueblo por correo (puedes ajustarlo en tu perfil).</p>'
    || '<p><a href="https://villadeciria.com">Entrar en la web</a></p>'
    || '<p style="color:#888;font-size:12px">Un saludo, el equipo de Villa de Ciria.</p></div>'
  );

  return new;
end;
$$;
