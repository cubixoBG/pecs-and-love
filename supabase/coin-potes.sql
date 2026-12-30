-- Coin potes : à coller en entier dans l'éditeur SQL de Supabase. Peut être relancé sans rien effacer.
-- La table est fermée : l'app passe uniquement par les trois fonctions ci-dessous.
begin;

create table if not exists public.potes (
  id uuid primary key,
  -- sha256 du secret : 256 bits tirés au hasard, donc pas besoin de sel ni de hachage lent.
  empreinte bytea not null,
  nom text not null check (char_length(nom) between 1 and 20),
  perso text not null check (perso ~ '^[a-z0-9_-]{1,30}$'),
  semaine date not null,
  seances int not null check (seances between 0 and 50),
  serie int not null check (serie between 0 and 1000),
  kilos numeric not null check (kilos between 0 and 1000000),
  vu_le timestamptz not null default now()
);

-- Records de force, ajoutés après coup : null tant que la personne n'en a pas.
alter table public.potes
  add column if not exists developpe_couche numeric(6, 2) check (developpe_couche > 0 and developpe_couche <= 1000),
  add column if not exists squat numeric(6, 2) check (squat > 0 and squat <= 1000),
  add column if not exists souleve_de_terre numeric(6, 2) check (souleve_de_terre > 0 and souleve_de_terre <= 1000);

alter table public.potes enable row level security;
-- Aucune règle d'accès : même avec un droit rendu par erreur, rien ne serait lisible.
revoke all on table public.potes from public, anon, authenticated;

-- L'ancienne signature doit partir : avec deux fonctions du même nom, l'API ne saurait pas laquelle appeler.
drop function if exists public.potes_envoyer(uuid, text, text, text, date, int, int, numeric);

-- `p_records` : objet avec les trois records, null pour un exercice sans record.
-- Les anciennes versions de l'app ne l'envoient pas : leurs records déjà connus sont gardés.
create or replace function public.potes_envoyer(
  p_id uuid, p_secret text, p_nom text, p_perso text, p_semaine date, p_seances int, p_serie int, p_kilos numeric,
  p_records jsonb default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_nom text := btrim(regexp_replace(p_nom, '\s+', ' ', 'g'));
  v_aujourdhui date := (now() at time zone 'utc')::date;
begin
  if p_id is null or p_secret is null or p_secret !~ '^[0-9a-f]{64}$' then
    raise exception 'identité invalide';
  end if;
  if v_nom is null or char_length(v_nom) not between 1 and 20 then
    raise exception 'nom invalide';
  end if;
  if p_perso is null or p_perso !~ '^[a-z0-9_-]{1,30}$' then
    raise exception 'perso invalide';
  end if;
  -- Un lundi, celui de la semaine en cours. Les marges couvrent les fuseaux horaires.
  if p_semaine is null or extract(isodow from p_semaine) <> 1
     or p_semaine not between v_aujourdhui - 7 and v_aujourdhui + 1 then
    raise exception 'semaine invalide';
  end if;

  if not exists (select 1 from public.potes p where p.id = p_id) then
    -- Une inscription à la fois, sinon le plafond pourrait être dépassé.
    perform pg_advisory_xact_lock(hashtext('potes_inscription'));
    if (select count(*) from public.potes) >= 200 then
      raise exception 'classement complet';
    end if;
  end if;

  -- Les scores hors limites sont ramenés aux bornes : une faute de frappe ne doit pas bloquer l'envoi.
  -- Un record nul ou négatif vaut « pas de record ».
  insert into public.potes as p (
    id, empreinte, nom, perso, semaine, seances, serie, kilos, vu_le, developpe_couche, squat, souleve_de_terre
  )
  values (
    p_id, sha256(convert_to(p_secret, 'UTF8')), v_nom, p_perso, p_semaine,
    least(greatest(p_seances, 0), 50), least(greatest(p_serie, 0), 1000), least(greatest(p_kilos, 0), 1000000), now(),
    nullif(round(least(greatest((p_records->>'developpe_couche')::numeric, 0), 1000), 2), 0),
    nullif(round(least(greatest((p_records->>'squat')::numeric, 0), 1000), 2), 0),
    nullif(round(least(greatest((p_records->>'souleve_de_terre')::numeric, 0), 1000), 2), 0)
  )
  on conflict (id) do update set
    nom = excluded.nom, perso = excluded.perso, semaine = excluded.semaine, seances = excluded.seances,
    serie = excluded.serie, kilos = excluded.kilos, vu_le = excluded.vu_le,
    developpe_couche = case when p_records is null then p.developpe_couche else excluded.developpe_couche end,
    squat = case when p_records is null then p.squat else excluded.squat end,
    souleve_de_terre = case when p_records is null then p.souleve_de_terre else excluded.souleve_de_terre end
  where p.empreinte = excluded.empreinte;
  if not found then
    raise exception 'secret refusé';
  end if;
end $$;

-- `semaine` permet à l'app de remettre à zéro les scores des semaines passées.
-- `kilos` ne sert plus qu'aux anciennes versions de l'app.
-- Les colonnes renvoyées ne peuvent pas changer sans supprimer la fonction.
drop function if exists public.potes_classement(uuid, text);
create function public.potes_classement(p_id uuid, p_secret text)
returns table (
  id uuid, nom text, perso text, semaine date, seances int, serie int, kilos numeric, vu_le bigint, moi boolean,
  developpe_couche numeric, squat numeric, souleve_de_terre numeric
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.potes p where p.id = p_id and p.empreinte = sha256(convert_to(p_secret, 'UTF8'))
  ) then
    raise exception 'secret refusé';
  end if;
  return query
    select p.id, p.nom, p.perso, p.semaine, p.seances, p.serie, p.kilos,
      floor(extract(epoch from p.vu_le) * 1000)::bigint, p.id = p_id,
      p.developpe_couche, p.squat, p.souleve_de_terre
    from public.potes p;
end $$;

create or replace function public.potes_quitter(p_id uuid, p_secret text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.potes p where p.id = p_id and p.empreinte = sha256(convert_to(p_secret, 'UTF8'));
  -- Une ligne déjà effacée n'est pas une erreur : l'app peut redemander après une coupure réseau.
  if exists (select 1 from public.potes p where p.id = p_id) then
    raise exception 'secret refusé';
  end if;
end $$;

-- Supabase donne d'office ces droits à anon et authenticated : on retire tout avant de rendre le nécessaire.
revoke execute on function
  public.potes_envoyer(uuid, text, text, text, date, int, int, numeric, jsonb),
  public.potes_classement(uuid, text),
  public.potes_quitter(uuid, text)
from public, anon, authenticated;
grant execute on function
  public.potes_envoyer(uuid, text, text, text, date, int, int, numeric, jsonb),
  public.potes_classement(uuid, text),
  public.potes_quitter(uuid, text)
to anon;

commit;

-- L'API découvre les nouvelles fonctions tout de suite.
notify pgrst, 'reload schema';
