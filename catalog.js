/* MAKODIGITALHUB — catalogue de la boutique (page Boutique + produits mis en avant sur l'accueil).
   Lit la table "products" de Supabase (clé publique) toutes les 2 minutes.
   Si Supabase n'est pas configuré : produits de DÉMONSTRATION signalés comme tels. */
(function () {
  "use strict";
  var C = window.CONFIG;
  var products = [], isDemo = false, state = "loading"; // loading | ok | error

  var DEMO = [ // volontairement sans prix ni disponibilité : rien d'inventé
    { id: "d1", name: "Écran de remplacement (exemple)", category: "screens", description: "Exemple de fiche produit.", price_fcfa: null, availability: "unknown", image_url: "" },
    { id: "d2", name: "Batterie de remplacement (exemple)", category: "batteries", description: "Exemple de fiche produit.", price_fcfa: null, availability: "unknown", image_url: "" },
    { id: "d3", name: "Chargeur et câble (exemple)", category: "chargers", description: "Exemple de fiche produit.", price_fcfa: null, availability: "unknown", image_url: "" }
  ];
  var MOUNTS = [
    { grid: "products", msg: "shop-msg", banner: "demo-banner", q: "q", cat: "cat", sort: "sort", featured: false },
    { grid: "home-products", msg: "home-shop-msg", banner: "home-demo-banner", featured: true, section: "home-products-section" }
  ];

  function $(id) { return document.getElementById(id); }
  function t(k, v) { return MDH.t(k, v); }
  function fmtPrice(n) { return Number(n).toLocaleString(MDH.lang() === "fr" ? "fr-FR" : "en-US") + " " + C.devise; }
  function clean(p) { // on ne fait jamais confiance aux données reçues
    var av = ["in_stock", "out_of_stock", "on_order", "unknown"];
    var price = (p.price_fcfa === null || p.price_fcfa === undefined || p.price_fcfa === "") ? null : Number(p.price_fcfa);
    return {
      id: String(p.id), name: String(p.name || "").slice(0, 120),
      category: MDH.CATEGORIES.indexOf(p.category) >= 0 ? p.category : "other",
      brand_compat: String(p.brand_compat || "").slice(0, 120), description: String(p.description || "").slice(0, 600),
      price_fcfa: (price !== null && isFinite(price) && price >= 0) ? price : null,
      availability: av.indexOf(p.availability) >= 0 ? p.availability : "unknown", image_url: MDH.safeHttps(p.image_url)
    };
  }

  function load() {
    if (!MDH.hasDb()) { products = DEMO.map(clean); isDemo = true; state = "ok"; render(); return; }
    MDH.rest("products?select=*&is_active=eq.true&order=created_at.desc&limit=500")
      .then(function (rows) { products = (Array.isArray(rows) ? rows : []).map(clean); isDemo = false; state = "ok"; render(); })
      .catch(function () { if (!products.length) state = "error"; render(); });
  }

  function visible(m) {
    var q = m.q && $(m.q) ? $(m.q).value.trim().toLowerCase() : "", cat = m.cat && $(m.cat) ? $(m.cat).value : "", sort = m.sort && $(m.sort) ? $(m.sort).value : "new";
    var list = products.filter(function (p) { return (!cat || p.category === cat) && (!q || (p.name + " " + p.brand_compat).toLowerCase().indexOf(q) >= 0); });
    if (sort === "name") list.sort(function (a, b) { return a.name.localeCompare(b.name); });
    if (sort === "pl" || sort === "ph") list.sort(function (a, b) {
      var x = a.price_fcfa, y = b.price_fcfa;
      if (x === null && y === null) return 0; if (x === null) return 1; if (y === null) return -1;
      return sort === "pl" ? x - y : y - x;
    });
    return m.featured ? list.slice(0, 3) : list;
  }
  function orderLink(p) {
    return MDH.waLink(t("wa.product", { name: p.name, price: p.price_fcfa !== null ? t("wa.price", { price: fmtPrice(p.price_fcfa) }) : "" }));
  }

  function card(p) {
    var art = MDH.el("article", { class: "product" }), img = MDH.el("div", { class: "product-img" });
    if (p.image_url) img.appendChild(MDH.el("img", { src: p.image_url, alt: p.name, loading: "lazy", width: "400", height: "300" }));
    else img.innerHTML = MDH.icon('<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>');
    var body = MDH.el("div", { class: "product-body" });
    body.appendChild(MDH.el("span", { class: "chip", text: t("cat." + p.category) }));
    body.appendChild(MDH.el("h3", { text: p.name }));
    if (p.brand_compat) body.appendChild(MDH.el("span", { class: "muted", text: p.brand_compat }));
    if (p.description) body.appendChild(MDH.el("p", { class: "muted", text: p.description.length > 90 ? p.description.slice(0, 90) + "…" : p.description }));
    body.appendChild(MDH.el("span", { class: "price", text: p.price_fcfa !== null ? fmtPrice(p.price_fcfa) : t("prod.noprice") }));
    var chips = MDH.el("div"); chips.appendChild(MDH.el("span", { class: "chip chip-" + p.availability, text: t("av." + p.availability) }));
    if (isDemo) chips.appendChild(MDH.el("span", { class: "chip chip-demo", text: t("prod.demo") }));
    body.appendChild(chips);
    var act = MDH.el("div", { class: "product-actions" }), det = MDH.el("button", { type: "button", class: "btn btn-outline", text: t("prod.details") });
    det.addEventListener("click", function () { openDetails(p); });
    act.appendChild(det);
    act.appendChild(MDH.el("a", { class: "btn btn-wa", href: orderLink(p), target: "_blank", rel: "noopener noreferrer", text: t("prod.order") }));
    body.appendChild(act); art.appendChild(img); art.appendChild(body);
    return art;
  }

  function openDetails(p) {
    var dlg = $("detail"); if (!dlg) return;
    var host = $("detail-body"); host.textContent = "";
    if (p.image_url) host.appendChild(MDH.el("img", { src: p.image_url, alt: p.name }));
    host.appendChild(MDH.el("h2", { text: p.name }));
    if (p.description) host.appendChild(MDH.el("p", { text: p.description }));
    var dl = MDH.el("dl", { class: "dl" });
    function row(k, v) { dl.appendChild(MDH.el("dt", { text: t(k) })); dl.appendChild(MDH.el("dd", { text: v })); }
    row("shop.category", t("cat." + p.category));
    if (p.brand_compat) row("prod.compat", p.brand_compat);
    row("prod.price", p.price_fcfa !== null ? fmtPrice(p.price_fcfa) : t("prod.noprice"));
    row("prod.avail", t("av." + p.availability));
    host.appendChild(dl);
    var act = MDH.el("div", { class: "product-actions" });
    act.appendChild(MDH.el("a", { class: "btn btn-wa", href: orderLink(p), target: "_blank", rel: "noopener noreferrer", text: t("prod.order") }));
    var close = MDH.el("button", { type: "button", class: "btn btn-outline", text: t("prod.close") });
    close.addEventListener("click", function () { dlg.close(); });
    act.appendChild(close); host.appendChild(act);
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }

  function renderMount(m) {
    var grid = $(m.grid), msg = $(m.msg); if (!grid) return;
    grid.textContent = ""; msg.textContent = ""; msg.className = "state hidden";
    var banner = $(m.banner); if (banner) banner.classList.toggle("hidden", !(isDemo && state === "ok"));
    if (m.section) $(m.section).classList.toggle("hidden", state === "error" || (state === "ok" && !products.length));
    if (state === "loading") { msg.textContent = t("shop.loading"); msg.className = "state"; return; }
    if (state === "error") { msg.textContent = t("shop.error"); msg.className = "state"; return; }
    if (!products.length) { msg.textContent = t("shop.empty"); msg.className = "state"; return; }
    var list = visible(m);
    if (!list.length) {
      msg.textContent = t("shop.noresult") + " "; msg.className = "state";
      var b = MDH.el("button", { type: "button", class: "btn btn-outline", text: t("shop.reset") });
      b.addEventListener("click", function () { if (m.q) { $(m.q).value = ""; $(m.cat).value = ""; } render(); });
      msg.appendChild(b); return;
    }
    list.forEach(function (p) { grid.appendChild(card(p)); });
  }
  function render() { MOUNTS.forEach(renderMount); }

  function fillSelects() {
    var sel = $("cat"), cur;
    if (sel) {
      cur = sel.value; sel.textContent = ""; sel.appendChild(MDH.el("option", { value: "", text: t("shop.all") }));
      MDH.CATEGORIES.forEach(function (c) { sel.appendChild(MDH.el("option", { value: c, text: t("cat." + c) })); }); sel.value = cur;
    }
    var so = $("sort");
    if (so) { cur = so.value || "new"; so.textContent = ""; ["new", "name", "pl", "ph"].forEach(function (s) { so.appendChild(MDH.el("option", { value: s, text: t("sort." + s) })); }); so.value = cur; }
  }

  function init() {
    fillSelects();
    ["q", "cat", "sort"].forEach(function (id) { var n = $(id); if (n) { n.addEventListener("input", render); n.addEventListener("change", render); } });
    document.addEventListener("mdh:lang", function () { fillSelects(); render(); });
    document.addEventListener("mdh:settings", render); // le numéro WhatsApp des boutons « Commander » suit les réglages
    render(); load();
    setInterval(load, C.rafraichissementMs || 120000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) load(); });
  }
  document.addEventListener("mdh:ready", init);
})();
