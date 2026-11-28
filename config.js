/* ============================================================
   MAKODIGITALHUB — CONFIGURATION CENTRALE
   C'est LE fichier à modifier pour changer vos informations.
   Chaque valeur est expliquée en français juste à côté.
   ============================================================ */
window.CONFIG = {
  // --- Identité ---
  nom: "MAKODIGITALHUB",

  // --- Contact (⚠️ valeurs provisoires : remplacez-les par les vraies) ---
  // Numéro WhatsApp : chiffres uniquement, avec l'indicatif du pays, SANS "+" ni espaces.
  // Exemple Bénin : 22901XXXXXXXX. La valeur ci-dessous est un FAUX numéro de test.
  whatsapp: "00000000000",
  telephone: "",            // ex : "+229 01 XX XX XX XX" (laisser vide si pas encore renseigné)
  email: "",                // ex : "contact@exemple.com" (laisser vide si pas disponible)

  // --- Lieu et horaires (à confirmer) ---
  ville: "",                // ex : "Cotonou, Bénin"
  adresse: "",              // adresse exacte ; si renseignée, un lien carte apparaît
  horaires: "",             // ex : "Lun–Sam : 8h–19h"  (laisser vide = « à confirmer »)

  // --- Réseaux sociaux (laisser vide si pas de compte) ---
  reseaux: {
    facebook: "",
    instagram: "",
    tiktok: "",
    youtube: ""
  },

  // --- Boutique ---
  devise: "FCFA",
  rafraichissementMs: 120000,   // le catalogue se met à jour toutes les 2 minutes

  // --- Catalogue en ligne (Supabase) ---
  // Voir GUIDE-DEBUTANT.md, étape 2. Tant que ces deux lignes sont vides,
  // le site affiche des produits de DÉMONSTRATION clairement signalés.
  supabaseUrl: "https://zjbwuhbtpcctgjknnwvi.supabase.co",
  supabaseCle: "sb_publishable_LpInMYE4eRoFxUsGnV0fQg_WAkkQYIQ",   // clé publique : sans danger. JAMAIS la clé "secret" / "service_role".

  // --- Langue par défaut ("fr" ou "en") ---
  langueParDefaut: "fr"
};
