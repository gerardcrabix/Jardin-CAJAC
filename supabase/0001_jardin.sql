-- CAJAC-Jardin : schéma Supabase.
-- À coller une fois dans SQL Editor, puis Run. Peut être rejoué sans risque.
-- Tout est préfixé « jardin_ » : le schéma peut partager un projet existant.
--
-- Accès : la clé publique de l'app ne suffit pas, et créer un compte non plus.
-- Seuls les comptes inscrits dans jardin_membres lisent ou écrivent.

-- 1. Membres -----------------------------------------------------------------
create table if not exists public.jardin_membres (
  user_id uuid primary key references auth.users (id) on delete cascade,
  ajoute_le timestamptz not null default now()
);

create or replace function public.jardin_est_membre() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.jardin_membres where user_id = (select auth.uid())) $$;

create or replace function public.jardin_horodater() returns trigger
language plpgsql set search_path = ''
as $$ begin new.modifie_le := now(); return new; end $$;

-- 2. Bibliothèque -------------------------------------------------------------
create table if not exists public.jardin_documents (
  id text primary key check (id ~ '^[a-z0-9-]{2,80}$'),
  titre text not null check (titre <> ''),
  auteur text not null default '',
  annee text not null default '',
  type text not null default 'livre' check (type in ('livre', 'revue', 'fiche', 'web')),
  note text not null default '',
  modifie_le timestamptz not null default now()
);

create table if not exists public.jardin_fiches (
  id text primary key check (id ~ '^[A-Z][0-9]{2,4}[A-Z]?$'),
  titre text not null check (titre <> ''),
  geste text not null,
  plantes text[] not null default '{}',
  varietes text[] not null default '{}',
  mois smallint[] not null default '{}' check (mois <@ '{1,2,3,4,5,6,7,8,9,10,11,12}'::smallint[]),
  mois_interdits smallint[] not null default '{}' check (mois_interdits <@ '{1,2,3,4,5,6,7,8,9,10,11,12}'::smallint[]),
  resume text not null check (resume <> ''),
  pourquoi text not null default '',
  condition text not null default '',
  materiel text[] not null default '{}',
  etapes text[] not null default '{}',
  doses text[] not null default '{}',
  erreurs text[] not null default '{}',
  suivi text not null default '',
  delai text not null default '',
  reconnaitre text not null default '',
  prevenir text not null default '',
  traiter text not null default '',
  desaccord text not null default '',
  limites text not null default '',
  produit boolean not null default false,
  modifie_le timestamptz not null default now(),
  constraint jardin_mois_coherents check (not mois && mois_interdits)
);

-- Résumé avec nos mots. La citation, facultative, reste courte : pas de copie
-- de pages entières.
create table if not exists public.jardin_passages (
  id bigint generated always as identity primary key,
  fiche_id text not null references public.jardin_fiches (id) on delete cascade,
  document_id text not null references public.jardin_documents (id),
  page text not null check (page <> ''),
  article text not null default '',
  resume text not null check (length(resume) between 1 and 600),
  citation text not null default '' check (length(citation) <= 250)
);
create index if not exists jardin_passages_fiche on public.jardin_passages (fiche_id);
create index if not exists jardin_passages_document on public.jardin_passages (document_id);

-- 3. Données du jardin ----------------------------------------------------------
-- Une ligne par arbre, note, tâche ou réglage, au format déjà utilisé sur le
-- téléphone. « supprime » garde la trace d'un effacement pour les autres
-- appareils. Les photos vont dans le stockage, pas ici.
create table if not exists public.jardin_objets (
  magasin text not null check (magasin in ('arbres', 'faits', 'journal', 'taches', 'kv')),
  id text not null,
  contenu jsonb,
  supprime boolean not null default false,
  modifie_le timestamptz not null default now(),
  primary key (magasin, id),
  check (supprime or contenu is not null)
);
create index if not exists jardin_objets_modifie on public.jardin_objets (modifie_le);

do $$
declare t text;
begin
  foreach t in array array['jardin_documents', 'jardin_fiches', 'jardin_objets'] loop
    execute format('drop trigger if exists horodater on public.%I', t);
    execute format('create trigger horodater before insert or update on public.%I for each row execute function public.jardin_horodater()', t);
  end loop;
end $$;

-- 4. Import d'un lot : tout ou rien ------------------------------------------------
-- { "documents": [...], "fiches": [{ ..., "passages": [...] }] }
-- Une fiche déjà présente est remplacée, avec ses passages.
create or replace function public.jardin_importer(lot jsonb) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  d jsonb; f jsonb; p jsonb; nd int := 0; nf int := 0; np int := 0;
begin
  for d in select * from jsonb_array_elements(coalesce(lot -> 'documents', '[]')) loop
    insert into public.jardin_documents as x (id, titre, auteur, annee, type, note)
    values (d ->> 'id', d ->> 'titre', coalesce(d ->> 'auteur', ''), coalesce(d ->> 'annee', ''), coalesce(d ->> 'type', 'livre'), coalesce(d ->> 'note', ''))
    on conflict (id) do update set titre = excluded.titre, auteur = excluded.auteur, annee = excluded.annee, type = excluded.type, note = excluded.note;
    nd := nd + 1;
  end loop;
  for f in select * from jsonb_array_elements(coalesce(lot -> 'fiches', '[]')) loop
    if jsonb_array_length(coalesce(f -> 'passages', '[]')) = 0 then
      raise exception 'Fiche % : aucun passage source', f ->> 'id';
    end if;
    begin
      insert into public.jardin_fiches (id, titre, geste, plantes, varietes, mois, mois_interdits, resume, pourquoi, condition, materiel, etapes, doses, erreurs, suivi, delai, reconnaitre, prevenir, traiter, desaccord, limites, produit)
      select r.id, r.titre, r.geste, coalesce(r.plantes, '{}'), coalesce(r.varietes, '{}'), coalesce(r.mois, '{}'), coalesce(r.mois_interdits, '{}'), r.resume,
        coalesce(r.pourquoi, ''), coalesce(r.condition, ''), coalesce(r.materiel, '{}'), coalesce(r.etapes, '{}'), coalesce(r.doses, '{}'), coalesce(r.erreurs, '{}'),
        coalesce(r.suivi, ''), coalesce(r.delai, ''), coalesce(r.reconnaitre, ''), coalesce(r.prevenir, ''), coalesce(r.traiter, ''), coalesce(r.desaccord, ''), coalesce(r.limites, ''), coalesce(r.produit, false)
      from jsonb_populate_record(null::public.jardin_fiches, f) r
      on conflict (id) do update set titre = excluded.titre, geste = excluded.geste, plantes = excluded.plantes, varietes = excluded.varietes, mois = excluded.mois,
        mois_interdits = excluded.mois_interdits, resume = excluded.resume, pourquoi = excluded.pourquoi, condition = excluded.condition, materiel = excluded.materiel,
        etapes = excluded.etapes, doses = excluded.doses, erreurs = excluded.erreurs, suivi = excluded.suivi, delai = excluded.delai, reconnaitre = excluded.reconnaitre,
        prevenir = excluded.prevenir, traiter = excluded.traiter, desaccord = excluded.desaccord, limites = excluded.limites, produit = excluded.produit;
      delete from public.jardin_passages where fiche_id = f ->> 'id';
      for p in select * from jsonb_array_elements(f -> 'passages') loop
        insert into public.jardin_passages (fiche_id, document_id, page, article, resume, citation)
        values (f ->> 'id', p ->> 'document_id', p ->> 'page', coalesce(p ->> 'article', ''), p ->> 'resume', coalesce(p ->> 'citation', ''));
        np := np + 1;
      end loop;
    exception when others then
      raise exception 'Fiche % refusée : %', f ->> 'id', sqlerrm;
    end;
    nf := nf + 1;
  end loop;
  return jsonb_build_object('documents', nd, 'fiches', nf, 'passages', np);
end $$;

-- 5. Droits ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['jardin_documents', 'jardin_fiches', 'jardin_passages', 'jardin_objets'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists membres on public.%I', t);
    execute format('create policy membres on public.%I for all to authenticated using ((select public.jardin_est_membre())) with check ((select public.jardin_est_membre()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Chacun voit s'il est membre. Personne ne s'ajoute depuis l'app.
alter table public.jardin_membres enable row level security;
drop policy if exists soi on public.jardin_membres;
create policy soi on public.jardin_membres for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.jardin_membres from anon, authenticated;
grant select on public.jardin_membres to authenticated;

revoke all on function public.jardin_est_membre() from public, anon;
revoke all on function public.jardin_importer(jsonb) from public, anon;
grant execute on function public.jardin_est_membre(), public.jardin_importer(jsonb) to authenticated;

-- 6. Photos : espace privé ----------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('jardin-photos', 'jardin-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
drop policy if exists jardin_photos on storage.objects;
create policy jardin_photos on storage.objects for all to authenticated
  using (bucket_id = 'jardin-photos' and (select public.jardin_est_membre()))
  with check (bucket_id = 'jardin-photos' and (select public.jardin_est_membre()));
