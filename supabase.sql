-- ============================================================
-- MAKODIGITALHUB — Base de données du catalogue (Supabase)
-- À coller dans Supabase > SQL Editor > New query > Run.
-- Ne supprime rien : crée seulement la table "products" si elle n'existe pas.
-- ============================================================

create table if not exists public.products (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 1 and 120),
  category     text not null default 'other'
               check (category in ('screens','batteries','chargers','audio','cases','connectors','it','other')),
  brand_compat text check (char_length(brand_compat) <= 120),
  description  text check (char_length(description) <= 600),
  price_fcfa   integer check (price_fcfa is null or price_fcfa >= 0),   -- vide = « Prix sur demande »
  availability text not null default 'unknown'
               check (availability in ('in_stock','out_of_stock','on_order','unknown')),
  image_url    text check (image_url is null or image_url ~ '^https://'),
  is_active    boolean not null default true,                            -- false = produit masqué sur le site
  created_at   timestamptz not null default now()
);

-- SÉCURITÉ : le public peut seulement LIRE les produits actifs.
-- Personne sans compte administrateur ne peut ajouter, modifier ou supprimer.
alter table public.products enable row level security;

drop policy if exists "Lecture publique des produits actifs" on public.products;
create policy "Lecture publique des produits actifs"
  on public.products for select
  to anon, authenticated
  using (is_active = true);

-- (Aucune règle insert/update/delete : seul le propriétaire, connecté au tableau de bord Supabase, peut modifier.)

-- Les valeurs possibles de "category" :
--   screens = Écrans de remplacement   batteries = Batteries   chargers = Chargeurs et câbles
--   audio = Écouteurs et accessoires audio   cases = Coques et protections d'écran
--   connectors = Connecteurs de charge   it = Accessoires informatiques   other = Autres pièces détachées
-- Les valeurs possibles de "availability" :
--   in_stock = En stock   out_of_stock = Rupture   on_order = Sur commande   unknown = À confirmer

-- ============================================================
-- Ajouts déjà appliqués dans ton projet Supabase (pour mémoire) :
--   tables admins, realisations, equipment, site_settings, bucket de photos "site-images",
--   et droits : lecture publique des éléments actifs, écriture réservée aux comptes de la table admins.
-- Ne pas relancer ce fichier sur un projet déjà configuré.
-- ============================================================


-- ===== Témoignages (déjà créé dans ton projet ; à relancer seulement sur un nouveau projet) =====
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author text not null check (char_length(author) between 1 and 80),
  body text not null check (char_length(body) between 1 and 400),
  rating smallint check (rating between 1 and 5),
  image_url text check (image_url is null or image_url ~ '^https://'),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.testimonials enable row level security;
create policy "public read active testimonials" on public.testimonials for select using (is_active = true or public.is_admin());
create policy "admin insert testimonials" on public.testimonials for insert with check (public.is_admin());
create policy "admin update testimonials" on public.testimonials for update using (public.is_admin()) with check (public.is_admin());
create policy "admin delete testimonials" on public.testimonials for delete using (public.is_admin());
