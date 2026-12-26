-- ============================================================================
-- BROUILLON JAMAIS DÉPLOYÉ NI TESTÉ. Ne pas l'exécuter en production.
-- Togevy, phase 2 : point de départ pour un serveur Supabase.
--
-- Rien dans l'appli 1.0.0 n'utilise ce fichier. Avant tout usage : l'essayer sur
-- un projet vide, écrire des essais d'accès et le faire relire.
--
-- CHOIX DE CE BROUILLON
-- * Le serveur peut LIRE le contenu. Ce n'est plus le chiffrement entre
--   téléphones de la version 1.0.0. Il faudra le dire clairement aux gens.
-- * Le serveur fixe l'heure et contrôle les droits. L'appli n'écrit jamais
--   directement dans les tables : elle appelle les fonctions « public.* ».
-- * Le journal garde les événements m.* de js/store.js. Les événements de groupe
--   deviennent des tables, pour que le serveur puisse vérifier les droits :
--     g.new  -> create_group      g.set -> set_group      g.add -> answer_join
--     g.role -> set_role          g.own -> transfer_group g.rm  -> remove_member
--     g.del  -> delete_group      u.set -> table profiles
--     m.rep  -> table reports     autres m.* -> append_event puis pull_events
--     g.key, g.box, signatures : inutiles dans ce modèle
--
-- RESTE À FAIRE (liste non complète)
-- * Règles fines de m.act côté serveur : fin de vote, vote unique, places
--   limitées, liste verrouillée. Elles sont encore appliquées à la relecture par
--   l'appli, comme dans act() de js/store.js.
-- * « Résultats après le vote » et « répondre pour voir » : encore cachés par
--   l'interface seulement.
-- * L'heure et l'ordre d'un vote anonyme peuvent aider à deviner son auteur.
-- * Filtre des contenus, outil pour les modérateurs, limites de fréquence,
--   contrôle d'âge, envoi des notifications, reprise des groupes existants.
-- * Effacement des fichiers par l'API Storage : supprimer une ligne en SQL
--   n'efface pas le fichier.
-- * Désactiver « Allow public access » dans les réglages Realtime.
-- ============================================================================

begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated; -- nécessaire aux règles RLS

-- ---------------------------------------------------------------- tables ------

create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 30),
  username   text check (username ~ '^[a-z0-9._]{1,24}$'),
  bio        text not null default '' check (char_length(bio) <= 140),
  avatar     jsonb not null default '{}'::jsonb check (pg_column_size(avatar) < 2000),
  created_at timestamptz not null default now()
);

create table public.groups (
  id         text primary key check (id ~ '^[A-Za-z0-9]{4,40}$'),
  name       text not null check (char_length(name) between 1 and 40),
  look       jsonb not null default '{}'::jsonb check (pg_column_size(look) < 4000),
  pin_all    boolean not null default true,
  invite_all boolean not null default false,
  ends_at    timestamptz,                       -- groupe temporaire
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id  text not null references public.groups (id) on delete cascade,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  role      text not null default 'member' check (role in ('owner', 'admin', 'member')),
  since     timestamptz not null default '-infinity', -- premier Moment visible
  joined_at timestamptz not null default now(),
  left_at   timestamptz,
  primary key (group_id, user_id)
);
create index group_members_user on public.group_members (user_id) where left_at is null;
create unique index one_owner on public.group_members (group_id) where role = 'owner' and left_at is null;

-- Ce que le serveur doit savoir d'un Moment pour contrôler les droits.
create table public.moments (
  id           text primary key,                -- identifiant de l'événement m.new
  group_id     text not null references public.groups (id) on delete cascade,
  author       uuid not null references public.profiles (id) on delete cascade,
  type         text not null check (type in ('photo','draw','note','mood','ping','event','poll','place','reco','music','link','question','list','goal','challenge','stat','countdown','capsule','mosaic','meme')),
  created_at   timestamptz not null default now(),
  expires_at   timestamptz,
  sealed_until timestamptz,                     -- capsule
  anonymous    boolean not null default false,  -- sondage ou question
  salt         uuid not null default gen_random_uuid() -- ne jamais l'envoyer à l'appli
);
create index moments_group on public.moments (group_id, created_at desc);

create table public.events (
  seq       bigint generated always as identity primary key,
  id        text not null unique check (id ~ '^[A-Za-z0-9]{4,40}$'),
  group_id  text not null references public.groups (id) on delete cascade,
  moment_id text,                               -- sans clé étrangère : m.del doit survivre
  author    uuid references public.profiles (id) on delete cascade, -- vide : événement du serveur
  kind      text not null check (kind in ('m.new','m.set','m.del','m.pin','m.re','m.com','m.comdel','m.act','u.del')),
  payload   jsonb not null default '{}'::jsonb check (octet_length(payload::text) < 60000),
  at        timestamptz not null default now()  -- heure du serveur
);
create index events_pull on public.events (group_id, seq);
create index events_moment on public.events (moment_id);

create table public.media (
  path      text primary key,                   -- groupe/auteur/fichier
  group_id  text not null references public.groups (id) on delete cascade,
  moment_id text not null references public.moments (id) on delete cascade,
  author    uuid not null references public.profiles (id) on delete cascade
);

create table public.invites (
  id         uuid primary key default gen_random_uuid(),
  code_hash  bytea not null unique,             -- jamais le code en clair
  group_id   text not null references public.groups (id) on delete cascade,
  created_by uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz,
  max_uses   int not null default 0 check (max_uses >= 0), -- 0 : sans limite
  used       int not null default 0,
  auto       boolean not null default false,
  history    boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.join_requests (
  id         uuid primary key default gen_random_uuid(),
  invite_id  uuid not null references public.invites (id) on delete cascade,
  group_id   text not null references public.groups (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  state      text not null default 'wait' check (state in ('wait', 'in', 'no')),
  created_at timestamptz not null default now(),
  unique (group_id, user_id)
);

create table public.blocks (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked_id),
  check (user_id <> blocked_id)
);

create table public.reports (
  id         uuid primary key default gen_random_uuid(),
  group_id   text references public.groups (id) on delete set null,
  moment_id  text not null,
  reporter   uuid references public.profiles (id) on delete set null,
  reason     text not null check (char_length(reason) between 1 and 200),
  state      text not null default 'open' check (state in ('open', 'done')),
  created_at timestamptz not null default now()
);

create table public.devices (                    -- pour les notifications
  user_id    uuid not null references public.profiles (id) on delete cascade,
  token      text not null,
  platform   text not null check (platform in ('ios', 'android', 'web')),
  created_at timestamptz not null default now(),
  primary key (user_id, token)
);

-- ------------------------------------------------- fonctions de contrôle ------

create function private.role_of(p_group text)
returns text language sql stable security definer set search_path = '' as $$
  select m.role from public.group_members m
  where m.group_id = p_group and m.user_id = (select auth.uid()) and m.left_at is null;
$$;

create function private.is_admin(p_group text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(private.role_of(p_group) in ('owner', 'admin'), false);
$$;

create function private.shares_group(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members a
    join public.group_members b on b.group_id = a.group_id
    where a.user_id = (select auth.uid()) and a.left_at is null
      and b.user_id = p_user and b.left_at is null);
$$;

-- Membre, arrivé à temps, Moment non expiré, auteur non bloqué.
create function private.sees_moment(p_moment text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.moments o
    join public.group_members m on m.group_id = o.group_id
    where o.id = p_moment and m.user_id = (select auth.uid()) and m.left_at is null
      and o.created_at >= m.since
      and (o.expires_at is null or o.expires_at > now())
      and not exists (select 1 from public.blocks b where b.user_id = m.user_id and b.blocked_id = o.author));
$$;

create function private.sees_file(p_path text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.media f join public.moments o on o.id = f.moment_id
    where f.path = p_path and private.sees_moment(o.id)
      and (o.sealed_until is null or o.sealed_until <= now() or o.author = (select auth.uid()))
      -- une image jointe à une réponse suit aussi le blocage de son auteur
      and not exists (select 1 from public.blocks b where b.user_id = (select auth.uid()) and b.blocked_id = f.author));
$$;

create function private.to_time(p jsonb) -- millisecondes JavaScript
returns timestamptz language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(p) = 'number' and (p #>> '{}')::numeric between 1 and 253402300799000
    then to_timestamp((p #>> '{}')::numeric::double precision / 1000) end;
$$;

-- Prévient les appareils ouverts qu'il y a du nouveau, sans envoyer le contenu.
create function private.ring(p_group text, p_seq bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send(jsonb_build_object('seq', p_seq), 'news', 'group:' || p_group, true);
end;
$$;

-- ------------------------------------------------------------------ groupes ---

create function public.create_group(p_id text, p_name text, p_look jsonb default '{}'::jsonb, p_ends timestamptz default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'connexion requise' using errcode = '42501'; end if;
  insert into public.groups (id, name, look, ends_at) values (p_id, p_name, p_look, p_ends);
  insert into public.group_members (group_id, user_id, role) values (p_id, auth.uid(), 'owner');
end;
$$;

create function public.set_group(p_id text, p_name text, p_look jsonb, p_pin_all boolean, p_invite_all boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin(p_id) then raise exception 'droit refusé' using errcode = '42501'; end if;
  update public.groups set name = p_name, look = p_look, pin_all = p_pin_all, invite_all = p_invite_all where id = p_id;
end;
$$;

create function public.set_role(p_group text, p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if private.role_of(p_group) is distinct from 'owner' or p_user = auth.uid() or p_role not in ('admin', 'member') then
    raise exception 'droit refusé' using errcode = '42501';
  end if;
  update public.group_members set role = p_role where group_id = p_group and user_id = p_user and left_at is null;
end;
$$;

create function public.transfer_group(p_group text, p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.groups where id = p_group for update;
  if private.role_of(p_group) is distinct from 'owner' or p_user = auth.uid()
     or not exists (select 1 from public.group_members where group_id = p_group and user_id = p_user and left_at is null) then
    raise exception 'droit refusé' using errcode = '42501';
  end if;
  update public.group_members set role = 'admin' where group_id = p_group and user_id = auth.uid();
  update public.group_members set role = 'owner' where group_id = p_group and user_id = p_user;
end;
$$;

create function public.remove_member(p_group text, p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare mine text; his text;
begin
  perform 1 from public.groups where id = p_group for update;
  mine := private.role_of(p_group);
  select role into his from public.group_members where group_id = p_group and user_id = p_user and left_at is null;
  if mine is null or his is null then raise exception 'droit refusé' using errcode = '42501'; end if;
  if p_user = auth.uid() then
    if mine = 'owner' then
      if exists (select 1 from public.group_members where group_id = p_group and user_id <> p_user and left_at is null) then
        raise exception 'transmets d''abord le groupe';
      end if;
      delete from public.groups where id = p_group; -- plus personne dedans
      return;
    end if;
  elsif not (mine = 'owner' or (mine = 'admin' and his = 'member')) then
    raise exception 'droit refusé' using errcode = '42501';
  end if;
  update public.group_members set left_at = now(), role = 'member' where group_id = p_group and user_id = p_user;
  delete from public.join_requests where group_id = p_group and user_id = p_user; -- pourra redemander
end;
$$;

create function public.delete_group(p_group text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if private.role_of(p_group) is distinct from 'owner' then raise exception 'droit refusé' using errcode = '42501'; end if;
  -- Avant : effacer les fichiers du groupe avec l'API Storage.
  delete from public.groups where id = p_group;
end;
$$;

-- -------------------------------------------------------------- invitations ---
-- L'appli crée le code et l'affiche ; le serveur n'en garde que l'empreinte.
-- Dix caractères ne suffisent que si le nombre d'essais est limité : à ajouter.

create function private.code_hash(p_code text)
returns bytea language sql immutable set search_path = '' as $$
  select sha256(convert_to('togevy.invite.v2' || upper(regexp_replace(p_code, '[^A-Za-z2-9]', '', 'g')), 'UTF8'));
$$;

create function public.create_invite(p_group text, p_code text, p_days int default 7, p_max int default 0, p_auto boolean default false, p_history boolean default true)
returns uuid language plpgsql security definer set search_path = '' as $$
declare res uuid;
begin
  if not (private.is_admin(p_group) or (private.role_of(p_group) is not null and (select invite_all from public.groups where id = p_group))) then
    raise exception 'droit refusé' using errcode = '42501';
  end if;
  if char_length(regexp_replace(p_code, '[^A-Za-z2-9]', '', 'g')) <> 10 then raise exception 'code invalide'; end if;
  insert into public.invites (code_hash, group_id, created_by, expires_at, max_uses, auto, history)
  values (private.code_hash(p_code), p_group, auth.uid(), case when p_days > 0 then now() + make_interval(days => p_days) end, p_max, p_auto, p_history)
  returning id into res;
  return res;
end;
$$;

create function private.admit(p_group text, p_user uuid, p_history boolean)
returns void language sql security definer set search_path = '' as $$
  insert into public.group_members (group_id, user_id, role, since)
  values (p_group, p_user, 'member', case when p_history then '-infinity'::timestamptz else now() end)
  on conflict (group_id, user_id) do update
    set role = 'member', since = excluded.since, joined_at = now(), left_at = null
    where public.group_members.left_at is not null;
$$;

-- Renvoie 'in', 'wait' ou 'gone'.
create function public.request_join(p_code text)
returns text language plpgsql security definer set search_path = '' as $$
declare v public.invites;
begin
  if auth.uid() is null then raise exception 'connexion requise' using errcode = '42501'; end if;
  select * into v from public.invites where code_hash = private.code_hash(p_code) for update;
  if not found or (v.expires_at is not null and v.expires_at < now()) or (v.max_uses > 0 and v.used >= v.max_uses) then return 'gone'; end if;
  if private.role_of(v.group_id) is not null then return 'in'; end if;
  if v.auto then
    perform private.admit(v.group_id, auth.uid(), v.history);
    update public.invites set used = used + 1 where id = v.id;
    return 'in';
  end if;
  insert into public.join_requests (invite_id, group_id, user_id) values (v.id, v.group_id, auth.uid())
  on conflict (group_id, user_id) do update set invite_id = excluded.invite_id, state = 'wait', created_at = now();
  return 'wait';
end;
$$;

create function public.answer_join(p_request uuid, p_yes boolean, p_history boolean default true)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.join_requests; v public.invites;
begin
  select * into r from public.join_requests where id = p_request and state = 'wait' for update;
  if not found then raise exception 'demande introuvable'; end if;
  if not (private.is_admin(r.group_id) or (private.role_of(r.group_id) is not null and (select invite_all from public.groups where id = r.group_id))) then
    raise exception 'droit refusé' using errcode = '42501';
  end if;
  if p_yes then
    select * into v from public.invites where id = r.invite_id for update;
    if v.max_uses > 0 and v.used >= v.max_uses then raise exception 'invitation épuisée'; end if;
    perform private.admit(r.group_id, r.user_id, p_history);
    update public.invites set used = used + 1 where id = r.invite_id;
  end if;
  update public.join_requests set state = case when p_yes then 'in' else 'no' end where id = p_request;
end;
$$;

-- ------------------------------------------------------ journal des Moments ---

-- Ajoute un événement. Le renvoyer deux fois ne change rien.
-- p_media : chemins des fichiers déjà envoyés, sous « groupe/auteur/ ».
create function public.append_event(p_id text, p_group text, p_kind text, p_moment text default null, p_payload jsonb default '{}'::jsonb, p_media text[] default '{}')
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid(); adm boolean; mine boolean; o public.moments; old public.events;
  res bigint; tgt text := p_moment; f text; a text := p_payload ->> 'a';
begin
  -- Le verrou garde les numéros dans l'ordre à l'intérieur d'un groupe.
  perform 1 from public.groups where id = p_group for update;
  if me is null or private.role_of(p_group) is null then raise exception 'droit refusé' using errcode = '42501'; end if;
  select * into old from public.events where id = p_id;
  if found then
    if old.author is distinct from me or old.group_id <> p_group then raise exception 'identifiant déjà pris'; end if;
    return old.seq;
  end if;
  adm := private.is_admin(p_group);

  if p_kind = 'm.new' then
    tgt := p_id;
    insert into public.moments (id, group_id, author, type, expires_at, sealed_until, anonymous)
    values (p_id, p_group, me, p_payload ->> 'type', private.to_time(p_payload -> 'exp'),
      case when p_payload ->> 'type' = 'capsule' then private.to_time(p_payload #> '{d,open}') end,
      p_payload ->> 'type' in ('poll', 'question') and coalesce(p_payload #> '{d,anon}' = 'true'::jsonb, false));
  else
    select * into o from public.moments where id = p_moment and group_id = p_group;
    if not found or not private.sees_moment(p_moment) then raise exception 'Moment introuvable'; end if;
    mine := o.author = me;
    case p_kind
      when 'm.set' then
        if not mine then raise exception 'droit refusé' using errcode = '42501'; end if;
        -- On ne peut pas retirer l'anonymat promis aux votants.
        if o.anonymous and p_payload #> '{d,anon}' = 'false'::jsonb then raise exception 'anonymat définitif'; end if;
        update public.moments set
          anonymous = anonymous or (type in ('poll', 'question') and coalesce(p_payload #> '{d,anon}' = 'true'::jsonb, false)),
          expires_at = case when p_payload ? 'exp' then private.to_time(p_payload -> 'exp') else expires_at end,
          sealed_until = case when type = 'capsule' and p_payload #> '{d,open}' is not null then private.to_time(p_payload #> '{d,open}') else sealed_until end
        where id = p_moment;
      when 'm.del' then
        if not (mine or adm) then raise exception 'droit refusé' using errcode = '42501'; end if;
        -- Le contenu part vraiment ; seul l'avis de suppression reste.
        delete from public.events where moment_id = p_moment;
        delete from public.moments where id = p_moment; -- les fichiers restent à effacer par l'API Storage
        p_payload := '{}'::jsonb;
      when 'm.pin' then
        if not (adm or (select pin_all from public.groups where id = p_group)) then raise exception 'droit refusé' using errcode = '42501'; end if;
      when 'm.comdel' then
        delete from public.events where id = p_payload ->> 'c' and moment_id = p_moment and kind = 'm.com' and (author = me or adm);
        if not found then raise exception 'droit refusé' using errcode = '42501'; end if;
      when 'm.act' then
        if not coalesce(case o.type
          when 'poll' then a in ('vote', 'opt', 'close') when 'event' then a = 'rsvp' when 'goal' then a in ('add', 'undo')
          when 'question' then a = 'ans' when 'challenge' then a in ('prog', 'done', 'join') when 'reco' then a = 'st'
          when 'list' then a in ('item', 'chk', 'del') when 'mosaic' then a = 'pic' end, false)
        then raise exception 'action inconnue'; end if;
        if a = 'close' and not (mine or adm) then raise exception 'droit refusé' using errcode = '42501'; end if;
      when 'm.re', 'm.com' then null;
      else raise exception 'événement inconnu';
    end case;
  end if;

  if p_kind in ('m.new', 'm.set', 'm.com', 'm.act') then
    foreach f in array coalesce(p_media, '{}') loop
      if f not like p_group || '/' || me::text || '/%' then raise exception 'fichier refusé' using errcode = '42501'; end if;
      insert into public.media (path, group_id, moment_id, author) values (f, p_group, tgt, me);
    end loop;
  end if;

  insert into public.events (id, group_id, moment_id, author, kind, payload)
  values (p_id, p_group, tgt, me, p_kind, p_payload) returning seq into res;
  perform private.ring(p_group, res);
  return res;
end;
$$;

-- Ce que l'appli reçoit : capsules fermées vidées, auteurs anonymes remplacés.
create function private.visible_events(p_group text)
returns table (seq bigint, id text, moment_id text, author uuid, author_key text, kind text, payload jsonb, at timestamptz)
language sql stable security definer set search_path = '' as $$
  select e.seq, e.id, e.moment_id,
    case when h.hide then null else e.author end,
    -- Même personne, même Moment : même clé. D'un Moment à l'autre : clé différente.
    case when h.hide then encode(sha256(convert_to(o.salt::text || e.author::text, 'UTF8')), 'hex') end,
    e.kind,
    case when o.sealed_until > now() and o.author <> (select auth.uid()) and e.kind in ('m.new', 'm.set')
      then jsonb_strip_nulls(jsonb_build_object('type', 'capsule', 'sealed', true,
        'd', jsonb_strip_nulls(jsonb_build_object('open', e.payload #> '{d,open}', 'hint', e.payload #> '{d,hint}'))))
      else e.payload end,
    e.at
  from public.events e
  left join public.moments o on o.id = e.moment_id
  cross join lateral (select coalesce(o.anonymous and e.kind = 'm.act' and e.payload ->> 'a' in ('vote', 'ans')
    and e.author <> (select auth.uid()), false) as hide) h
  where e.group_id = p_group and private.role_of(p_group) is not null
    and (e.kind in ('m.del', 'u.del') or private.sees_moment(e.moment_id))
    and not exists (select 1 from public.blocks b where b.user_id = (select auth.uid()) and b.blocked_id = e.author);
$$;

create function public.pull_events(p_group text, p_after bigint default 0, p_limit int default 500)
returns table (seq bigint, id text, moment_id text, author uuid, author_key text, kind text, payload jsonb, at timestamptz)
language sql stable security definer set search_path = '' as $$
  select * from private.visible_events(p_group) v where v.seq > p_after order by v.seq limit least(greatest(p_limit, 1), 500);
$$;

-- À appeler quand une capsule s'ouvre, puisque son événement a déjà été reçu vide.
create function public.reload_moment(p_group text, p_moment text)
returns table (seq bigint, id text, moment_id text, author uuid, author_key text, kind text, payload jsonb, at timestamptz)
language sql stable security definer set search_path = '' as $$
  select * from private.visible_events(p_group) v where v.moment_id = p_moment order by v.seq;
$$;

create function public.report_moment(p_moment text, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.sees_moment(p_moment) then raise exception 'Moment introuvable'; end if;
  insert into public.reports (group_id, moment_id, reporter, reason)
  select group_id, id, auth.uid(), p_reason from public.moments where id = p_moment;
end;
$$;

-- --------------------------------------------------------- départ définitif ---
-- Première moitié. Une fonction serveur doit ensuite effacer les fichiers avec
-- l'API Storage, révoquer Sign in with Apple, puis supprimer l'utilisateur dans
-- auth.users, ce qui efface son profil et tout ce qui en dépend.
create function public.prepare_account_deletion()
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g record; o record; heir uuid; s bigint;
begin
  if me is null then raise exception 'connexion requise' using errcode = '42501'; end if;
  for g in select group_id, role from public.group_members where user_id = me and left_at is null loop
    perform 1 from public.groups where id = g.group_id for update;
    if g.role = 'owner' then
      select user_id into heir from public.group_members
        where group_id = g.group_id and user_id <> me and left_at is null
        order by (role = 'admin') desc, joined_at limit 1;
      if heir is null then delete from public.groups where id = g.group_id; continue; end if;
      update public.group_members set role = 'admin' where group_id = g.group_id and user_id = me;
      update public.group_members set role = 'owner' where group_id = g.group_id and user_id = heir;
    end if;
  end loop;
  -- Aussi dans les groupes déjà quittés.
  for o in select id, group_id from public.moments where author = me loop
    delete from public.events where moment_id = o.id;
    delete from public.moments where id = o.id;
    insert into public.events (id, group_id, moment_id, kind)
    values (replace(gen_random_uuid()::text, '-', ''), o.group_id, o.id, 'm.del');
  end loop;
  for g in select group_id from public.group_members where user_id = me loop
    delete from public.events where group_id = g.group_id and author = me;
    -- Demande aux autres appareils d'oublier réponses, votes et réactions.
    insert into public.events (id, group_id, kind, payload)
    values (replace(gen_random_uuid()::text, '-', ''), g.group_id, 'u.del', jsonb_build_object('by', me)) returning seq into s;
    perform private.ring(g.group_id, s);
  end loop;
end;
$$;

-- --------------------------------------------------------------------- RLS ----

alter table public.profiles      enable row level security;
alter table public.groups        enable row level security;
alter table public.group_members enable row level security;
alter table public.moments       enable row level security; -- aucune règle : accès direct refusé
alter table public.events        enable row level security; -- aucune règle : passer par pull_events
alter table public.media         enable row level security; -- aucune règle : accès direct refusé
alter table public.invites       enable row level security;
alter table public.join_requests enable row level security;
alter table public.blocks        enable row level security;
alter table public.reports       enable row level security;
alter table public.devices       enable row level security;

create policy "voir son profil et ceux de ses groupes" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.shares_group(id)
    or exists (select 1 from public.join_requests r where r.user_id = profiles.id and r.state = 'wait' and private.is_admin(r.group_id)));
create policy "créer son profil" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "modifier son profil" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "voir ses groupes" on public.groups for select to authenticated using (private.role_of(id) is not null);
create policy "voir les membres de ses groupes" on public.group_members for select to authenticated using (private.role_of(group_id) is not null);

create policy "voir les invitations" on public.invites for select to authenticated
  using (private.is_admin(group_id) or (created_by = (select auth.uid()) and private.role_of(group_id) is not null));
create policy "annuler une invitation" on public.invites for delete to authenticated
  using (private.is_admin(group_id) or (created_by = (select auth.uid()) and private.role_of(group_id) is not null));

create policy "voir les demandes" on public.join_requests for select to authenticated
  using (user_id = (select auth.uid()) or private.is_admin(group_id));
create policy "retirer sa demande" on public.join_requests for delete to authenticated using (user_id = (select auth.uid()));

create policy "gérer ses blocages" on public.blocks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "voir les signalements de son groupe" on public.reports for select to authenticated using (private.is_admin(group_id));
create policy "gérer ses appareils" on public.devices for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Droits de table : le strict nécessaire, en plus des règles ci-dessus.
revoke all on public.profiles, public.groups, public.group_members, public.moments, public.events, public.media,
  public.invites, public.join_requests, public.blocks, public.reports, public.devices from anon, authenticated;
grant select, insert on public.profiles to authenticated;
grant update (name, username, bio, avatar) on public.profiles to authenticated;
grant select on public.groups, public.group_members, public.reports to authenticated;
grant select (id, group_id, created_by, expires_at, max_uses, used, auto, history, created_at), delete on public.invites to authenticated;
grant select, delete on public.join_requests to authenticated;
grant select, insert, delete on public.blocks to authenticated;
grant select, insert, delete on public.devices to authenticated;

-- --------------------------------------------------------------- fonctions ----

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.role_of(text), private.is_admin(text), private.shares_group(uuid), private.sees_file(text) to authenticated;

revoke execute on function
  public.create_group(text, text, jsonb, timestamptz), public.set_group(text, text, jsonb, boolean, boolean),
  public.set_role(text, uuid, text), public.transfer_group(text, uuid), public.remove_member(text, uuid), public.delete_group(text),
  public.create_invite(text, text, int, int, boolean, boolean), public.request_join(text), public.answer_join(uuid, boolean, boolean),
  public.append_event(text, text, text, text, jsonb, text[]), public.pull_events(text, bigint, int), public.reload_moment(text, text),
  public.report_moment(text, text), public.prepare_account_deletion()
from public, anon;
grant execute on function
  public.create_group(text, text, jsonb, timestamptz), public.set_group(text, text, jsonb, boolean, boolean),
  public.set_role(text, uuid, text), public.transfer_group(text, uuid), public.remove_member(text, uuid), public.delete_group(text),
  public.create_invite(text, text, int, int, boolean, boolean), public.request_join(text), public.answer_join(uuid, boolean, boolean),
  public.append_event(text, text, text, text, jsonb, text[]), public.pull_events(text, bigint, int), public.reload_moment(text, text),
  public.report_moment(text, text), public.prepare_account_deletion()
to authenticated;

-- ---------------------------------------------------- images et temps réel ----

insert into storage.buckets (id, name, public) values ('moments', 'moments', false);

create policy "envoyer dans son dossier" on storage.objects for insert to authenticated
  with check (bucket_id = 'moments' and private.role_of((storage.foldername(name))[1]) is not null
    and (storage.foldername(name))[2] = (select auth.uid())::text);
create policy "voir les images permises" on storage.objects for select to authenticated
  using (bucket_id = 'moments' and private.sees_file(name));

-- Canal privé « group:<id> » : recevoir seulement. L'envoi vient de la base.
create policy "écouter ses groupes" on realtime.messages for select to authenticated
  using (realtime.messages.extension = 'broadcast'
    and (select realtime.topic()) like 'group:%'
    and private.role_of(substr((select realtime.topic()), 7)) is not null);

commit;
