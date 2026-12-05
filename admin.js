/* MAKOtech — espace administrateur.
   Connexion par e-mail + mot de passe (Supabase Auth). Les droits sont vérifiés par Supabase (RLS) :
   même si quelqu'un copiait cette page, sans compte administrateur il ne pourrait rien modifier. */
(function () {
  "use strict";
  var C = window.CONFIG, BASE = (C.supabaseUrl || "").replace(/\/$/, ""), KEY = C.supabaseCle, SK = "mdh_admin_session";
  var BUCKET = "site-images", PUBLIC_PREFIX = BASE + "/storage/v1/object/public/" + BUCKET + "/";

  var CAT_PRODUCT = [["screens", "Écrans de remplacement"], ["batteries", "Batteries"], ["chargers", "Chargeurs et câbles"], ["audio", "Écouteurs et accessoires audio"], ["cases", "Coques et protections d'écran"], ["connectors", "Connecteurs de charge"], ["it", "Accessoires informatiques"], ["other", "Autres pièces détachées"]];
  var AVAIL = [["unknown", "À confirmer"], ["in_stock", "En stock"], ["on_order", "Sur commande"], ["out_of_stock", "Rupture de stock"]];
  var CAT_WORK = [["phone", "Réparation de smartphones"], ["computer", "Maintenance d'ordinateurs"], ["technical", "Interventions techniques"]];
  function label(list, v) { for (var i = 0; i < list.length; i++) if (list[i][0] === v) return list[i][1]; return v; }

  function $(id) { return document.getElementById(id); }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var a in (attrs || {})) { if (a === "text") n.textContent = attrs[a]; else n.setAttribute(a, attrs[a]); }
    (kids || []).forEach(function (k) { if (k) n.appendChild(k); });
    return n;
  }
  function msg(text, kind) { var m = $("msg"); m.textContent = text || ""; m.className = "admin-msg" + (kind ? " " + kind : ""); if (text) m.scrollIntoView({ block: "nearest" }); }
  function httpsOk(u) { return typeof u === "string" && /^https:\/\//i.test(u); }

  /* ---------- Session ---------- */
  var session = null;
  try { session = JSON.parse(localStorage.getItem(SK)); } catch (e) { session = null; }
  function saveSession(s) { session = s; try { localStorage.setItem(SK, JSON.stringify(s)); } catch (e) { /* ignoré */ } }
  function clearSession() { session = null; try { localStorage.removeItem(SK); } catch (e) { /* ignoré */ } }
  function toSession(j) {
    return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || (Math.floor(Date.now() / 1000) + (j.expires_in || 3600)), user: { id: j.user && j.user.id, email: j.user && j.user.email } };
  }
  function login(email, password) {
    return fetch(BASE + "/auth/v1/token?grant_type=password", { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ email: email, password: password }) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) throw new Error(r.status === 400 ? "Adresse e-mail ou mot de passe incorrect." : "Connexion impossible pour le moment. Réessaie dans un instant.");
          saveSession(toSession(j));
        });
      });
  }
  function refresh() {
    if (!session || !session.refresh_token) { clearSession(); return Promise.reject(new Error("Session expirée. Reconnecte-toi.")); }
    return fetch(BASE + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: session.refresh_token }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { clearSession(); throw new Error("Session expirée. Reconnecte-toi."); } saveSession(toSession(j)); }); });
  }

  /* ---------- Appels à la base (avec le jeton de l'administrateur) ---------- */
  /* Messages d'erreur clairs (le détail technique reste entre parenthèses, utile pour demander de l'aide) */
  var FIELD_NAMES = { author: "le nom", body: "le texte de l'avis (1 à 400 caractères)", rating: "la note (1 à 5)", image_url: "la photo", name: "le nom", title: "le titre", description: "la description", category: "la catégorie", price_fcfa: "le prix", availability: "la disponibilité", before_url: "la photo « avant »", after_url: "la photo « après »", brand_compat: "les marques compatibles" };
  function fieldFromMessage(m) {
    var hit = /constraint "[a-z_]*?_([a-z_]+)_check"/.exec(m || "") || /column "([a-z_]+)"/.exec(m || "");
    if (!hit) return "";
    var k = hit[1]; return FIELD_NAMES[k] ? " Vérifie " + FIELD_NAMES[k] + "." : "";
  }
  function explain(status, j) {
    var tech = " (code " + status + (j.code ? " / " + j.code : "") + ")", m = String(j.message || "");
    if (status === 401 || status === 403) return "Action refusée : ce compte n'a pas les droits d'administrateur. Reconnecte-toi puis réessaie." + tech;
    if (j.code === "23514") return "Une valeur n'est pas acceptée : elle est trop longue, trop courte ou mal écrite." + fieldFromMessage(m) + tech;
    if (j.code === "23502") return "Un champ obligatoire est vide." + fieldFromMessage(m) + tech;
    if (j.code === "22P02" || j.code === "22003") return "Un nombre ou un format n'est pas valide (pas d'espace, pas de virgule)." + tech;
    if (j.code === "23505") return "Cet élément existe déjà." + tech;
    if (j.code === "PGRST204" || j.code === "42703" || j.code === "PGRST205") return "Le site et la base de données ne sont pas synchronisés : un champ ou une table n'existe pas côté Supabase. Envoie-moi ce message pour que je corrige." + fieldFromMessage(m) + tech;
    if (status === 413) return "Le fichier est trop gros. Choisis une photo plus légère." + tech;
    if (status === 429) return "Trop de demandes. Attends une minute puis réessaie." + tech;
    if (status >= 500) return "Le serveur Supabase ne répond pas correctement. Réessaie dans quelques minutes." + tech;
    if (status === 400) return "Les informations envoyées ne sont pas acceptées. Vérifie les champs du formulaire." + fieldFromMessage(m) + tech;
    return "Une erreur est survenue." + tech;
  }
  function netError(e) { return e && e.name === "TypeError" ? new Error("Pas de connexion à Internet, ou Supabase est inaccessible. Vérifie ta connexion puis réessaie.") : e; }

  function api(path, opts, retry) {
    opts = opts || {};
    if (!session) return Promise.reject(new Error("Session expirée. Reconnecte-toi."));
    var pre = (session.expires_at - 60 < Date.now() / 1000) ? refresh() : Promise.resolve();
    return pre.then(function () {
      var headers = Object.assign({ apikey: KEY, Authorization: "Bearer " + session.access_token }, opts.headers || {});
      var body = opts.body;
      if (opts.json !== undefined) { headers["Content-Type"] = "application/json"; body = JSON.stringify(opts.json); }
      return fetch(BASE + path, { method: opts.method || "GET", headers: headers, body: body });
    }).then(function (r) {
      if (r.status === 401 && !retry) return refresh().then(function () { return api(path, opts, true); });
      if (!r.ok) {
        return r.json().catch(function () { return {}; }).then(function (j) { throw new Error(explain(r.status, j || {})); });
      }
      return r.status === 204 ? null : r.json().catch(function () { return null; });
    }).catch(function (e) { throw netError(e); });
  }

  /* ---------- Photos : réduction puis envoi ---------- */
  function compress(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return Promise.reject(new Error("Format non accepté : utilise une photo JPG, PNG ou WebP."));
    if (typeof createImageBitmap !== "function") return Promise.reject(new Error("Ce navigateur ne peut pas préparer la photo. Essaie avec Chrome."));
    return createImageBitmap(file).then(function (bmp) {
      var scale = Math.min(1, 1000 / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
      var cv = document.createElement("canvas"); cv.width = w; cv.height = h; cv.getContext("2d").drawImage(bmp, 0, 0, w, h);
      return new Promise(function (res) { cv.toBlob(res, "image/webp", 0.8); }).then(function (b) {
        if (b && b.type === "image/webp") return b;
        return new Promise(function (res) { cv.toBlob(res, "image/jpeg", 0.82); });
      });
    });
  }
  function upload(folder, blob) {
    var name = folder + "/" + (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)) + (blob.type === "image/webp" ? ".webp" : ".jpg");
    return api("/storage/v1/object/" + BUCKET + "/" + name, { method: "POST", body: blob, headers: { "Content-Type": blob.type } }).then(function () { return PUBLIC_PREFIX + name; });
  }
  function removeImage(url) { // nettoyage discret : on ne bloque jamais l'action principale
    if (url && url.indexOf(PUBLIC_PREFIX) === 0) return api("/storage/v1/object/" + BUCKET + "/" + url.slice(PUBLIC_PREFIX.length), { method: "DELETE" }).catch(function () { /* ignoré */ });
    return Promise.resolve();
  }

  /* ---------- Formulaire générique (fenêtre) ---------- */
  function buildField(f, values) {
    var wrap = el("div", { class: "field" }), id = "f-" + f.key, input, getter, errBox = el("div", { class: "field-error", role: "alert" });
    if (f.type === "checkbox") {
      input = el("input", { id: id, type: "checkbox" }); input.checked = values[f.key] !== false;
      var lab = el("label", { for: id, class: "check" }, [input, el("span", { text: " " + f.label })]);
      wrap.appendChild(lab); if (f.hint) wrap.appendChild(el("div", { class: "muted small", text: f.hint }));
      return { node: wrap, get: function () { return input.checked; }, validate: function () { return ""; } };
    }
    wrap.appendChild(el("label", { for: id, text: f.label + (f.required ? " *" : "") }));
    if (f.type === "image") {
      var url = values[f.key] || "", prev = el("img", { class: "thumb-lg", alt: "", width: "120", height: "90" }), status = el("div", { class: "muted small" });
      var file = el("input", { id: id, type: "file", accept: "image/jpeg,image/png,image/webp" });
      var rm = el("button", { type: "button", class: "btn btn-outline", text: "Retirer la photo" });
      function paint() { if (url) { prev.setAttribute("src", url); prev.classList.remove("hidden"); rm.classList.remove("hidden"); } else { prev.classList.add("hidden"); rm.classList.add("hidden"); } }
      file.addEventListener("change", function () {
        var fl = file.files[0]; if (!fl) return; status.textContent = "Préparation et envoi de la photo…"; file.disabled = true;
        compress(fl).then(function (b) { return upload(f.folder, b); })
          .then(function (u) { url = u; status.textContent = "Photo envoyée. Pense à enregistrer."; paint(); })
          .catch(function (e) { status.textContent = e.message; })
          .then(function () { file.disabled = false; file.value = ""; });
      });
      rm.addEventListener("click", function () { url = ""; status.textContent = "Photo retirée. Pense à enregistrer."; paint(); });
      wrap.appendChild(prev); wrap.appendChild(file); wrap.appendChild(rm); wrap.appendChild(status); paint();
      if (f.hint) wrap.appendChild(el("div", { class: "muted small", text: f.hint }));
      wrap.appendChild(errBox);
      return { node: wrap, get: function () { return url; }, validate: function () { return ""; } };
    }
    if (f.type === "textarea") input = el("textarea", { id: id, maxlength: String(f.max || 600) });
    else if (f.type === "select") { input = el("select", { id: id }); f.options.forEach(function (o) { input.appendChild(el("option", { value: o[0], text: o[1] })); }); }
    else input = el("input", { id: id, type: f.type === "number" ? "number" : "text", maxlength: String(f.max || 120) });
    if (f.type === "number") { input.setAttribute("min", "0"); input.setAttribute("step", "1"); input.setAttribute("inputmode", "numeric"); }
    if (f.placeholder) input.setAttribute("placeholder", f.placeholder);
    var v = values[f.key]; input.value = (v === null || v === undefined) ? "" : String(v);
    wrap.appendChild(input); if (f.hint) wrap.appendChild(el("div", { class: "muted small", text: f.hint })); wrap.appendChild(errBox);
    getter = function () { return input.value.trim(); };
    function validate() {
      var val = getter(), e = "";
      if (f.required && !val) e = "Ce champ est obligatoire.";
      else if (val && f.type === "number" && !/^\d+$/.test(val)) e = "Entre un nombre entier, sans espace ni virgule.";
      else if (val && f.pattern && !f.pattern.test(val)) e = f.patternMsg || "Valeur invalide.";
      errBox.textContent = e; if (e) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
      return e;
    }
    input.addEventListener("blur", validate);
    return { node: wrap, get: getter, validate: validate };
  }

  function openForm(cfg) { // cfg: {title, fields, values, onSave(values)->Promise}
    var dlg = el("dialog", { "aria-label": cfg.title }), body = el("div", { class: "dialog-body" }), form = el("form", { novalidate: "novalidate" });
    body.appendChild(el("h2", { text: cfg.title }));
    var built = cfg.fields.map(function (f) { var b = buildField(f, cfg.values || {}); form.appendChild(b.node); return { f: f, b: b }; });
    var err = el("div", { class: "field-error", role: "alert" });
    var save = el("button", { type: "submit", class: "btn btn-gold", text: "Enregistrer" });
    var cancel = el("button", { type: "button", class: "btn btn-outline", text: "Annuler" });
    form.appendChild(err); form.appendChild(el("div", { class: "product-actions" }, [save, cancel]));
    body.appendChild(form); dlg.appendChild(body); document.body.appendChild(dlg);
    cancel.addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("close", function () { dlg.remove(); });
    form.addEventListener("submit", function (e) {
      e.preventDefault(); if (save.disabled) return;
      var bad = built.filter(function (x) { return x.b.validate(); }); if (bad.length) { return; }
      var out = {}; built.forEach(function (x) { out[x.f.key] = x.b.get(); });
      save.disabled = true; save.textContent = "Enregistrement…"; err.textContent = "";
      cfg.onSave(out).then(function () { dlg.close(); }).catch(function (ex) { err.textContent = ex.message; save.disabled = false; save.textContent = "Enregistrer"; });
    });
    dlg.showModal();
  }

  function confirmDelete(name, onYes) {
    var dlg = el("dialog", { "aria-label": "Confirmer la suppression" }), body = el("div", { class: "dialog-body" });
    body.appendChild(el("h2", { text: "Supprimer « " + name + " » ?" }));
    body.appendChild(el("p", { text: "Cette action est définitive. Pour seulement le cacher du site, modifie-le et décoche « Visible sur le site »." }));
    var yes = el("button", { type: "button", class: "btn btn-danger", text: "Supprimer définitivement" }), no = el("button", { type: "button", class: "btn btn-outline", text: "Annuler" });
    var err = el("div", { class: "field-error", role: "alert" });
    body.appendChild(err); body.appendChild(el("div", { class: "product-actions" }, [yes, no])); dlg.appendChild(body); document.body.appendChild(dlg);
    no.addEventListener("click", function () { dlg.close(); }); dlg.addEventListener("close", function () { dlg.remove(); });
    yes.addEventListener("click", function () { yes.disabled = true; onYes().then(function () { dlg.close(); }).catch(function (e) { err.textContent = e.message; yes.disabled = false; }); });
    dlg.showModal();
  }

  /* ---------- Listes : produits et réalisations ---------- */
  function listPanel(cfg) {
    var host = $("panel"); host.textContent = "";
    var head = el("div", { class: "admin-head" }, [el("h2", { text: cfg.title })]);
    var add = el("button", { type: "button", class: "btn btn-gold", text: cfg.addLabel }); head.appendChild(add); host.appendChild(head); if (cfg.intro) host.appendChild(el("p", { class: "muted", text: cfg.intro }));
    var list = el("div", { class: "admin-list" }, [el("p", { class: "muted", text: "Chargement…" })]); host.appendChild(list);
    function reload() {
      return api(cfg.path + "?select=*&order=created_at.desc").then(function (rows) {
        list.textContent = "";
        if (!rows.length) { list.appendChild(el("div", { class: "state", text: cfg.empty })); return; }
        rows.forEach(function (r) {
          var thumb = el("div", { class: "thumb" }); var u = cfg.thumb(r); if (httpsOk(u)) thumb.appendChild(el("img", { src: u, alt: "", loading: "lazy", width: "64", height: "64" }));
          var info = el("div", { class: "admin-row-info" }, [el("strong", { text: cfg.name(r) }), el("span", { class: "muted small", text: cfg.meta(r) })]);
          var edit = el("button", { type: "button", class: "btn btn-outline", text: "Modifier" });
          var del = el("button", { type: "button", class: "btn btn-outline", text: "Supprimer" });
          edit.addEventListener("click", function () { cfg.edit(r, reload); });
          del.addEventListener("click", function () { confirmDelete(cfg.name(r), function () { return api(cfg.path + "?id=eq." + encodeURIComponent(r.id), { method: "DELETE" }).then(function () { cfg.images(r).forEach(removeImage); msg("Supprimé.", "ok"); return reload(); }); }); });
          list.appendChild(el("div", { class: "admin-row" }, [thumb, info, el("div", { class: "admin-row-actions" }, [edit, del])]));
        });
      }).catch(function (e) { list.textContent = ""; msg(e.message, "error"); });
    }
    add.addEventListener("click", function () { cfg.edit(null, reload); });
    reload();
  }

  function showProducts() {
    var fields = [
      { key: "name", label: "Nom du produit", type: "text", required: true, max: 120 },
      { key: "category", label: "Catégorie", type: "select", options: CAT_PRODUCT },
      { key: "brand_compat", label: "Marque ou compatibilité", type: "text", max: 120, placeholder: "Ex. Samsung A14" },
      { key: "description", label: "Description courte", type: "textarea", max: 600 },
      { key: "price_fcfa", label: "Prix en FCFA", type: "number", hint: "Laisse vide pour afficher « Prix sur demande »." },
      { key: "availability", label: "Disponibilité", type: "select", options: AVAIL, hint: "Choisis « En stock » seulement si le produit est vraiment disponible." },
      { key: "image_url", label: "Photo", type: "image", folder: "products", hint: "JPG, PNG ou WebP. Elle est réduite automatiquement." },
      { key: "is_active", label: "Visible sur le site", type: "checkbox" }
    ];
    listPanel({
      title: "Produits", intro: "Visibles dans la page Boutique du site. Le prix vide affiche « Prix sur demande ».", addLabel: "Ajouter un produit", path: "/rest/v1/products", empty: "Aucun produit pour l'instant. Clique sur « Ajouter un produit ».",
      name: function (r) { return r.name; }, thumb: function (r) { return r.image_url; }, images: function (r) { return [r.image_url]; },
      meta: function (r) { return label(CAT_PRODUCT, r.category) + " · " + (r.price_fcfa !== null && r.price_fcfa !== undefined ? Number(r.price_fcfa).toLocaleString("fr-FR") + " " + C.devise : "Prix sur demande") + " · " + label(AVAIL, r.availability) + (r.is_active ? "" : " · MASQUÉ"); },
      edit: function (r, reload) {
        openForm({
          title: r ? "Modifier le produit" : "Ajouter un produit", fields: fields, values: r || { category: "other", availability: "unknown", is_active: true },
          onSave: function (v) {
            var row = { name: v.name, category: v.category, brand_compat: v.brand_compat || null, description: v.description || null, price_fcfa: v.price_fcfa === "" ? null : Number(v.price_fcfa), availability: v.availability, image_url: v.image_url || null, is_active: v.is_active };
            var p = r ? api("/rest/v1/products?id=eq." + encodeURIComponent(r.id), { method: "PATCH", json: row }) : api("/rest/v1/products", { method: "POST", json: row });
            return p.then(function () { if (r && r.image_url && r.image_url !== row.image_url) removeImage(r.image_url); msg("Enregistré. Le site se met à jour en moins de 2 minutes.", "ok"); return reload(); });
          }
        });
      }
    });
  }

  function showWork() {
    var fields = [
      { key: "title", label: "Titre", type: "text", required: true, max: 120, placeholder: "Ex. Remplacement d'écran Samsung" },
      { key: "category", label: "Catégorie", type: "select", options: CAT_WORK },
      { key: "description", label: "Description", type: "textarea", max: 600 },
      { key: "before_url", label: "Photo « avant »", type: "image", folder: "work", hint: "Publie uniquement de vraies interventions, avec l'accord du client." },
      { key: "after_url", label: "Photo « après »", type: "image", folder: "work" },
      { key: "is_active", label: "Visible sur le site", type: "checkbox" }
    ];
    listPanel({
      title: "Réalisations", intro: "Visibles dans la page Nos réalisations et sur l'accueil (3 dernières).", addLabel: "Ajouter une réalisation", path: "/rest/v1/realisations", empty: "Aucune réalisation. Clique sur « Ajouter une réalisation » quand tu as de vraies photos.",
      name: function (r) { return r.title; }, thumb: function (r) { return r.after_url || r.before_url; }, images: function (r) { return [r.before_url, r.after_url]; },
      meta: function (r) { return label(CAT_WORK, r.category) + (r.is_active ? "" : " · MASQUÉ"); },
      edit: function (r, reload) {
        openForm({
          title: r ? "Modifier la réalisation" : "Ajouter une réalisation", fields: fields, values: r || { category: "technical", is_active: true },
          onSave: function (v) {
            var row = { title: v.title, category: v.category, description: v.description || null, before_url: v.before_url || null, after_url: v.after_url || null, is_active: v.is_active };
            var p = r ? api("/rest/v1/realisations?id=eq." + encodeURIComponent(r.id), { method: "PATCH", json: row }) : api("/rest/v1/realisations", { method: "POST", json: row });
            return p.then(function () {
              if (r) { if (r.before_url && r.before_url !== row.before_url) removeImage(r.before_url); if (r.after_url && r.after_url !== row.after_url) removeImage(r.after_url); }
              msg("Enregistré.", "ok"); return reload();
            });
          }
        });
      }
    });
  }

  /* ---------- Matériel de travail ---------- */
  function showEquipment() {
    var fields = [
      { key: "name", label: "Nom du matériel ou de l'outil", type: "text", required: true, max: 120, placeholder: "Ex. Station de soudure à air chaud" },
      { key: "description", label: "À quoi il sert", type: "textarea", max: 600 },
      { key: "image_url", label: "Photo", type: "image", folder: "equipment", hint: "Photo de ton vrai matériel. Elle est réduite automatiquement." },
      { key: "is_active", label: "Visible sur le site", type: "checkbox" }
    ];
    listPanel({
      title: "Matériel de travail", intro: "Visible dans la page À propos et sur l'accueil (4 premiers). Montre les vrais outils que tu utilises.",
      addLabel: "Ajouter du matériel", path: "/rest/v1/equipment", empty: "Aucun matériel pour l'instant. Clique sur « Ajouter du matériel ».",
      name: function (r) { return r.name; }, thumb: function (r) { return r.image_url; }, images: function (r) { return [r.image_url]; },
      meta: function (r) { return (r.description ? r.description.slice(0, 60) + (r.description.length > 60 ? "…" : "") : "Sans description") + (r.is_active ? "" : " · MASQUÉ"); },
      edit: function (r, reload) {
        openForm({
          title: r ? "Modifier le matériel" : "Ajouter du matériel", fields: fields, values: r || { is_active: true },
          onSave: function (v) {
            var row = { name: v.name, description: v.description || null, image_url: v.image_url || null, is_active: v.is_active };
            var p = r ? api("/rest/v1/equipment?id=eq." + encodeURIComponent(r.id), { method: "PATCH", json: row }) : api("/rest/v1/equipment", { method: "POST", json: row });
            return p.then(function () { if (r && r.image_url && r.image_url !== row.image_url) removeImage(r.image_url); msg("Enregistré. Visible sur le site en moins de 2 minutes.", "ok"); return reload(); });
          }
        });
      }
    });
  }

  /* ---------- Témoignages (vrais avis de clients, avec leur accord) ---------- */
  function showTestimonials() {
    var fields = [
      { key: "author", label: "Nom du client (ou prénom + initiale)", type: "text", required: true, max: 80, placeholder: "Ex. Awa K." },
      { key: "body", label: "Son avis, tel qu'il l'a donné", type: "textarea", required: true, max: 400, hint: "Écris seulement un avis réel, publié avec l'accord du client." },
      { key: "rating", label: "Note de 1 à 5 (facultatif)", type: "text", max: 1, pattern: /^[1-5]?$/, patternMsg: "Un chiffre de 1 à 5, ou laisse vide." },
      { key: "image_url", label: "Photo du client (facultatif)", type: "image", folder: "testimonials", hint: "Seulement avec l'accord du client." },
      { key: "is_active", label: "Visible sur le site", type: "checkbox" }
    ];
    listPanel({
      title: "Témoignages", intro: "Les avis de tes vrais clients. La section n'apparaît sur le site que s'il y en a au moins un visible.",
      addLabel: "Ajouter un témoignage", path: "/rest/v1/testimonials", empty: "Aucun témoignage pour l'instant. Ajoute-en seulement quand un client te donne son accord.",
      name: function (r) { return r.author; }, thumb: function (r) { return r.image_url; }, images: function (r) { return [r.image_url]; },
      meta: function (r) { return String(r.body || "").slice(0, 60) + (String(r.body || "").length > 60 ? "…" : "") + (r.is_active ? "" : " · MASQUÉ"); },
      edit: function (r, reload) {
        var vals = r ? Object.assign({}, r, { rating: r.rating == null ? "" : String(r.rating) }) : { is_active: true, rating: "" };
        openForm({
          title: r ? "Modifier le témoignage" : "Ajouter un témoignage", fields: fields, values: vals,
          onSave: function (v) {
            var row = { author: v.author, body: v.body, rating: v.rating ? Number(v.rating) : null, image_url: v.image_url || null, is_active: v.is_active };
            var p = r ? api("/rest/v1/testimonials?id=eq." + encodeURIComponent(r.id), { method: "PATCH", json: row }) : api("/rest/v1/testimonials", { method: "POST", json: row });
            return p.then(function () { if (r && r.image_url && r.image_url !== row.image_url) removeImage(r.image_url); msg("Enregistré. Visible sur le site en moins de 2 minutes.", "ok"); return reload(); });
          }
        });
      }
    });
  }

  /* ---------- Profil et coordonnées (table site_settings) ---------- */
  var SOC = /^https:\/\/\S+$/;
  var GROUPS = {
    profile: {
      title: "Mon profil et mon histoire",
      intro: "Ces informations apparaissent sur l'accueil et dans la page À propos. Écris seulement des faits réels.",
      fields: [
        { key: "profil_photo", label: "Photo de profil", type: "image", folder: "profile", hint: "Une photo claire de toi (ou du responsable). Elle s'affiche en rond." },
        { key: "profil_nom", label: "Nom affiché", type: "text", max: 80, placeholder: "Ex. Samwil" },
        { key: "profil_titre", label: "Titre ou métier", type: "text", max: 120, placeholder: "Ex. Technicien en informatique et réparation de téléphones" },
        { key: "profil_bio_fr", label: "Présentation courte (français)", type: "textarea", max: 1500, hint: "Laisse une ligne vide pour changer de paragraphe." },
        { key: "profil_bio_en", label: "Présentation courte (anglais)", type: "textarea", max: 1500, hint: "Facultatif : sans version anglaise, le français est affiché." },
        { key: "hero_photo", label: "Photo principale de l'accueil (facultatif)", type: "image", folder: "hero", hint: "Remplace la photo d'accueil par défaut. Mets une vraie photo de toi ou de ton atelier." },
        { key: "histoire_fr", label: "Notre histoire (français)", type: "textarea", max: 2000 },
        { key: "histoire_en", label: "Notre histoire (anglais)", type: "textarea", max: 2000 }
      ]
    },
    contact: {
      title: "Coordonnées et réseaux",
      intro: "Affichées sur l'accueil, dans la page Contact et en bas de chaque page.",
      fields: [
        { key: "whatsapp", label: "Numéro WhatsApp", type: "text", required: true, max: 15, pattern: /^\d{8,15}$/, patternMsg: "Chiffres seulement, avec l'indicatif du pays, sans + ni espaces (ex. 22901XXXXXXXX).", hint: "Chiffres seulement, avec l'indicatif du pays, sans + ni espaces." },
        { key: "telephone", label: "Téléphone affiché", type: "text", max: 30, placeholder: "+229 ..." },
        { key: "email", label: "Adresse e-mail", type: "text", max: 120, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, patternMsg: "Adresse e-mail invalide." },
        { key: "ville", label: "Ville et zone d'intervention", type: "text", max: 120 },
        { key: "adresse", label: "Adresse exacte (facultatif)", type: "text", max: 200, hint: "Si tu la renseignes, un lien vers la carte apparaît sur la page Contact." },
        { key: "horaires", label: "Horaires d'ouverture", type: "text", max: 120, placeholder: "Ex. Lun–Sam : 8h–19h" },
        { key: "facebook", label: "Lien Facebook", type: "text", max: 200, pattern: SOC, patternMsg: "Le lien doit commencer par https://" },
        { key: "instagram", label: "Lien Instagram", type: "text", max: 200, pattern: SOC, patternMsg: "Le lien doit commencer par https://" },
        { key: "tiktok", label: "Lien TikTok", type: "text", max: 200, pattern: SOC, patternMsg: "Le lien doit commencer par https://" },
        { key: "youtube", label: "Lien YouTube", type: "text", max: 200, pattern: SOC, patternMsg: "Le lien doit commencer par https://" }
      ]
    }
  };
  function showSettings(group) {
    var g = GROUPS[group], host = $("panel"); host.textContent = ""; host.appendChild(el("p", { class: "muted", text: "Chargement…" }));
    api("/rest/v1/site_settings?select=data&id=eq.1").then(function (rows) {
      var d = (rows && rows[0] && rows[0].data) || {}, soc = C.reseaux || {};
      var base = { whatsapp: C.whatsapp, telephone: C.telephone, email: C.email, ville: C.ville, adresse: C.adresse, horaires: C.horaires, facebook: soc.facebook, instagram: soc.instagram, tiktok: soc.tiktok, youtube: soc.youtube };
      var cur = Object.assign({}, base, d);
      host.textContent = ""; host.appendChild(el("h2", { text: g.title })); host.appendChild(el("p", { class: "muted", text: g.intro }));
      var form = el("form", { class: "form-card", novalidate: "novalidate" }), built = g.fields.map(function (f) { var b = buildField(f, cur); form.appendChild(b.node); return { f: f, b: b }; });
      var save = el("button", { type: "submit", class: "btn btn-gold", text: "Enregistrer" }); form.appendChild(save); host.appendChild(form);
      form.addEventListener("submit", function (e) {
        e.preventDefault(); if (save.disabled) return;
        if (built.filter(function (x) { return x.b.validate(); }).length) return;
        var out = {}; built.forEach(function (x) { out[x.f.key] = x.b.get(); });
        var merged = Object.assign({}, d, out); // on garde les autres réglages intacts
        save.disabled = true; save.textContent = "Enregistrement…";
        api("/rest/v1/site_settings?id=eq.1", { method: "PATCH", json: { data: merged, updated_at: new Date().toISOString() } })
          .then(function () {
            g.fields.forEach(function (f) { if (f.type === "image" && d[f.key] && d[f.key] !== out[f.key]) removeImage(d[f.key]); });
            d = merged; msg("Enregistré. Les visiteurs le voient en moins de 2 minutes.", "ok");
          }).catch(function (ex) { msg(ex.message, "error"); })
          .then(function () { save.disabled = false; save.textContent = "Enregistrer"; });
      });
    }).catch(function (e) { host.textContent = ""; msg(e.message, "error"); });
  }

  /* ---------- Navigation et démarrage ---------- */
  function showTab(name) {
    msg("");
    document.querySelectorAll(".tab").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-tab") === name)); });
    if (name === "products") showProducts(); else if (name === "work") showWork(); else if (name === "equipment") showEquipment(); else if (name === "testimonials") showTestimonials(); else showSettings(name);
  }
  function showLogin() { $("app-view").classList.add("hidden"); $("logout").classList.add("hidden"); $("login-view").classList.remove("hidden"); }
  function showApp() {
    $("login-view").classList.add("hidden"); $("app-view").classList.remove("hidden"); $("logout").classList.remove("hidden"); showTab("products");
  }
  function checkAdmin() {
    return api("/rest/v1/admins?select=user_id").then(function (rows) {
      if (!rows || !rows.length) { throw new Error("Ce compte n'est pas administrateur de ce site."); }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (!BASE || !KEY) { msg("Le site n'est pas encore relié à Supabase (voir config.js).", "error"); return; }
    document.querySelectorAll(".tab").forEach(function (b) { b.addEventListener("click", function () { showTab(b.getAttribute("data-tab")); }); });
    $("logout").addEventListener("click", function () {
      var tok = session && session.access_token; clearSession();
      if (tok) fetch(BASE + "/auth/v1/logout", { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + tok } }).catch(function () { /* ignoré */ });
      msg("Tu es déconnecté.", "ok"); showLogin();
    });
    $("login-form").addEventListener("submit", function (e) {
      e.preventDefault(); var btn = e.target.querySelector("button"); if (btn.disabled) return;
      var email = $("email").value.trim(), pw = $("password").value;
      if (!email || !pw) { msg("Entre ton adresse e-mail et ton mot de passe.", "error"); return; }
      btn.disabled = true; msg("Connexion…");
      login(email, pw).then(checkAdmin).then(function () { $("password").value = ""; msg(""); showApp(); })
        .catch(function (ex) { clearSession(); msg(ex.message, "error"); }).then(function () { btn.disabled = false; });
    });
    if (session) { checkAdmin().then(showApp).catch(function () { clearSession(); showLogin(); }); } else showLogin();
  });
})();
