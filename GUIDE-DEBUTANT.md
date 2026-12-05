# Guide débutant — MAKOtech

Ce guide t'explique, pas à pas, comment modifier ton site et le mettre en ligne **gratuitement**.
Tout ce qui est utilisé ici est gratuit : GitHub (compte gratuit), GitHub Pages (hébergement gratuit), Supabase (offre gratuite).

---

## 0. Comment le site est organisé

Le site est **une seule page** : tout s'ouvre depuis l'accueil avec le menu (Accueil, Nos services, Boutique, Nos réalisations, À propos, Contact, Demander une réparation), sans recharger. Les anciens liens (`services.html`, `boutique.html`…) redirigent automatiquement vers la bonne section.

## 0 bis. L'espace administrateur (modifier le site sans toucher au code)

**Adresse à garder pour toi** : `https://TON-NOM.github.io/makodigitalhub/admin.html` (mets-la dans tes favoris). Aucun bouton ni lien du site ne mène vers cette page, et elle n'est pas référencée par Google. La vraie protection est ton compte : sans lui, personne ne peut rien modifier.

Cinq onglets :
- **Produits** : ajouter, modifier, supprimer, photo, masquer → page Boutique.
- **Réalisations** : photos avant/après → page Nos réalisations et accueil.
- **Matériel de travail** : photo et description de tes vrais outils → page À propos et accueil.
- **Mon profil** : photo de profil, nom, titre, présentation, histoire, photo principale de l'accueil → accueil et page À propos.
- **Coordonnées** : WhatsApp, téléphone, e-mail, ville, adresse, horaires, réseaux sociaux → accueil, page Contact et bas de page.

Ce que tu enregistres est visible par les visiteurs en moins de 2 minutes (recharge la page du site si besoin).

**Bon à savoir :**
- Ne partage jamais ton mot de passe, même avec moi.
- Pour cacher un élément sans le supprimer, modifie-le et décoche « Visible sur le site ».
- Les photos sont réduites automatiquement (JPG, PNG ou WebP).
- **Sécurité conseillée** : dans Supabase, **Authentication → Sign In / Providers**, désactive « Allow new users to sign up », et active la protection contre les mots de passe piratés (Authentication → Attack Protection, selon ton offre).
- Mot de passe oublié : Supabase → Authentication → Users → ton compte → envoyer un lien de récupération.

---

## 1. Où modifier chaque information ?

| Ce que tu veux changer | Où | Comment |
|---|---|---|
| Numéro WhatsApp | `config.js` → `whatsapp` | Chiffres seulement, avec l'indicatif, sans `+` ni espaces (ex. `22901XXXXXXXX`) |
| Téléphone, e-mail | `config.js` → `telephone`, `email` | Écris entre guillemets. Vide = « À confirmer » |
| Ville, adresse, horaires | `config.js` → `ville`, `adresse`, `horaires` | Si tu mets une adresse, un lien carte apparaît |
| Réseaux sociaux | `config.js` → `reseaux` | Mets le lien complet qui commence par `https://` |
| Devise, rythme de mise à jour | `config.js` → `devise`, `rafraichissementMs` | 120000 = 2 minutes |
| Couleurs principales | `style.css`, tout en haut (`:root`) | `--navy` (bleu nuit), `--gold` (or), `--blue` (bleu électrique) |
| Textes du site (FR et EN) | `i18n.js` | Cherche la phrase et change-la dans les deux langues |
| Histoire de l'entreprise | `i18n.js` → `about.story.todo` | Remplace par ton vrai texte (FR et EN) |
| Produits, prix, images, catégories | Supabase (voir étape 2) | Tableau comme Excel, **sans toucher au code** |

> Le numéro dans `config.js` est actuellement un **faux numéro de test** (`00000000000`). Tant que tu ne l'as pas remplacé, une bande jaune s'affiche en haut du site pour te le rappeler. Elle disparaît toute seule dès que tu mets un vrai numéro.

---

## 2. Le catalogue (Supabase, gratuit)

Le site lit tes produits dans une petite base de données et se met à jour **toutes les 2 minutes**, sans reconstruire le site.

> ✅ **Déjà fait pour toi** : la table `products` est créée dans ton projet Supabase actif, et l'adresse + la clé publique sont déjà dans `config.js`. Tu peux donc passer directement au point 4 (ajouter tes produits). Les points 1 à 3 ci-dessous ne servent que si tu veux recommencer dans un autre projet.

1. Crée un compte sur **supabase.com** (gratuit) puis clique sur **New project**. Choisis un nom (ex. `makodigitalhub`), un mot de passe de base de données (garde-le pour toi, ne le partage jamais) et la région la plus proche.
2. Quand le projet est prêt, ouvre **SQL Editor** → **New query**. Copie tout le contenu du fichier `supabase.sql`, colle-le, puis clique sur **Run**. Cela crée la table `products` et la protège : le public peut **seulement lire** les produits actifs.
3. Va dans **Project Settings → API**. Note deux choses :
   - **Project URL** → à mettre dans `config.js` → `supabaseUrl`
   - La clé **publishable** (anciennement « anon ») → à mettre dans `config.js` → `supabaseCle`
   - ⚠️ **Ne mets JAMAIS** la clé `secret` / `service_role` dans le site. Elle donnerait tous les droits à n'importe qui.
4. Ajoute tes produits : **Table Editor → products → Insert row**. Remplis :
   - `name` : nom du produit
   - `category` : `screens`, `batteries`, `chargers`, `audio`, `cases`, `connectors`, `it` ou `other`
   - `brand_compat` : marque ou compatibilité (facultatif)
   - `description` : courte description (facultatif)
   - `price_fcfa` : prix en FCFA (laisse vide = « Prix sur demande »)
   - `availability` : `in_stock`, `out_of_stock`, `on_order` ou `unknown` — **ne mets `in_stock` que si c'est vrai**
   - `image_url` : lien d'une photo qui commence par `https://` (facultatif)
   - `is_active` : décoche pour **masquer** un produit sans le supprimer
5. Pour **modifier** un produit : change la ligne. Pour le **supprimer** : supprime la ligne. Le site se met à jour en moins de 2 minutes.

**Photos des produits (gratuit)** : dans Supabase, **Storage → New bucket** (coche « Public bucket »), envoie tes photos compressées, puis copie le lien public de chaque photo dans `image_url`.

Tant que `supabaseUrl` et `supabaseCle` sont vides, le site montre 3 produits **de démonstration** marqués « Démonstration », sans prix ni stock.

---

## 3. Mettre le site en ligne sur GitHub Pages (gratuit)

1. Crée un compte sur **github.com**.
2. Clique sur **New repository**, nomme-le (ex. `makodigitalhub`), choisis **Public**, puis **Create repository**.
3. Clique sur **uploading an existing file**, glisse **tous les fichiers du dossier `makodigitalhub`** (remplace les anciens, y compris `admin.html`, `admin.js`, `style.css`, `i18n.js`) (pas le dossier lui-même, son contenu : `index.html`, `config.js`, `style.css`, etc.), puis **Commit changes**.
4. Va dans **Settings → Pages**. Sous **Branch**, choisis `main` et le dossier `/ (root)`, puis **Save**.
5. Attends 1 à 2 minutes. Ton site est disponible à l'adresse `https://TON-NOM.github.io/makodigitalhub/`.

Pour modifier plus tard : ouvre le fichier sur GitHub, clique sur le crayon ✏️, change, puis **Commit changes**. Le site se met à jour en quelques minutes.

> Ton dépôt est public : n'y mets **jamais** de mot de passe ni de clé secrète. Le numéro WhatsApp et la clé *publishable* Supabase sont faits pour être publics.

**Vérifications après la mise en ligne** (à faire sur ton téléphone) :
- Toutes les sections s'ouvrent depuis le menu, sans quitter l'accueil.
- Aucun lien du site ne mène vers l'espace administrateur.
- Le bouton WhatsApp ouvre bien **ta** conversation.
- Le bouton « English » change la langue.
- Un produit ajouté dans Supabase apparaît dans la boutique après 2 minutes.

**Retour en arrière** : sur GitHub, ouvre **Commits**, choisis une ancienne version et recopie-la. Rien n'est perdu.

---

## 4. Réalisations et matériel (photos)

Ces deux espaces restent masqués tant que tu n'as rien ajouté : on n'affiche que de **vraies** photos (avec l'accord du client pour les réparations). Ajoute-les dans l'espace administrateur, onglets **Réalisations** et **Matériel de travail**.

## 5. Ce qui fonctionne et ce qui ne fonctionne pas encore

- ✅ Navigation, menu mobile, français/anglais, catalogue avec recherche, filtres, tri et fenêtre de détails.
- ✅ Formulaires avec vérification des champs et messages d'erreur ; ils préparent un message WhatsApp.
- ⚠️ **Aucune demande n'est enregistrée** sur le site : le client doit appuyer lui-même sur « Envoyer sur WhatsApp ». C'est écrit clairement sur la page.
- ⚠️ Pas de panier ni de paiement en ligne (volontaire, version 1). Une vente n'est jamais confirmée automatiquement.
- ⚠️ Pas de vraies photos de technicien/atelier : le visuel d'accueil est une illustration. Tu pourras ajouter tes vraies photos dans le dossier `assets`.
- ⚠️ Le site n'est **pas** encore référencé sur Google : il le sera seulement après sa mise en ligne et son indexation (tu peux créer un compte gratuit **Google Search Console** pour l'accélérer).
- ⚠️ Les mentions légales sont une base : complète-les avec les informations réelles de ton entreprise (statut, enregistrement) selon la loi de ton pays.

## 6. À confirmer par toi avant de publier

1. Ton vrai numéro WhatsApp, téléphone, e-mail, ville, horaires.
2. La liste des services que tu **proposes vraiment** (retire dans `i18n.js` ceux que tu ne fais pas).
3. Ton histoire et tes engagements réels (page « À propos »).
4. Tes premiers produits réels, avec prix et stocks exacts.


## 7. Nouveau design MAKOtech (d'après ta maquette)

- **Remplace tous les fichiers sur GitHub, y compris le dossier `assets/`** (il contient la photo d'accueil et l'image du bandeau).
- **Témoignages** : nouvel onglet dans l'espace administrateur. Les faux avis de la maquette n'ont PAS été copiés : la section n'apparaît que si tu ajoutes un vrai avis, avec l'accord du client.
- **Photo d'accueil** : celle de la maquette est utilisée par défaut. Si ce n'est pas toi, remplace-la dans Mon profil → « Photo principale de l'accueil ».
- **Services « Réseaux & Internet » et « Tablettes »** viennent de ta maquette : garde-les seulement si tu les proposes vraiment.
- **Coordonnées** : mets ton vrai numéro WhatsApp dans l'admin → Coordonnées (le numéro actuel est provisoire).
- **Rendez-vous** : le formulaire envoie un message WhatsApp ; c'est toi qui confirmes le rendez-vous.
- **Sécurité Supabase** : active « Leaked password protection » (Authentication → Sign In / Providers → Email).
