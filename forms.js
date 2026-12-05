/* MAKOtech — formulaires (réparation et contact).
   Rien n'est enregistré : après validation, on prépare un message WhatsApp que le visiteur envoie lui-même. */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function t(k, v) { return MDH.t(k, v); }

  function setError(input, key) {
    var holder = $("err-" + input.id);
    if (key) { input.setAttribute("aria-invalid", "true"); if (holder) holder.textContent = t(key); }
    else { input.removeAttribute("aria-invalid"); if (holder) holder.textContent = ""; }
    return !key;
  }
  function check(input) {
    var v = input.value.trim();
    if (input.dataset.required !== undefined && !v) return setError(input, "err.required");
    if (input.dataset.kind === "phone") {
      var digits = v.replace(/[\s().-]/g, "").replace(/^\+/, "");
      if (!/^\d{8,15}$/.test(digits)) return setError(input, "err.phone");
    }
    if (input.dataset.min && v.length < Number(input.dataset.min)) return setError(input, "err.short");
    return setError(input, null);
  }
  function wireValidation(form) {
    var fields = form.querySelectorAll("[data-required],[data-kind],[data-min]");
    fields.forEach(function (f) {
      f.addEventListener("blur", function () { check(f); });           // vérification quand on quitte le champ
      f.addEventListener("input", function () { if (f.getAttribute("aria-invalid")) check(f); }); // l'erreur disparaît dès la correction
    });
    return function validateAll() {
      var ok = true, first = null;
      fields.forEach(function (f) { if (!check(f)) { ok = false; if (!first) first = f; } });
      if (first) first.focus();
      return ok;
    };
  }
  function lock(btn) { btn.disabled = true; setTimeout(function () { btn.disabled = false; }, 4000); } // évite les doubles envois

  /* ---------- Formulaire de réparation ---------- */
  function initRepair() {
    var form = $("repair-form"); if (!form) return;
    var svc = $("service");
    function fillServices() {
      var cur = svc.value; svc.textContent = "";
      svc.appendChild(MDH.el("option", { value: "", text: t("rep.choose") }));
      MDH.SERVICES.filter(function (s) { return s.items; }).forEach(function (s) {
        var g = MDH.el("optgroup", { label: t("svc." + s.id) });
        for (var i = 1; i <= s.items; i++) g.appendChild(MDH.el("option", { value: "svc." + s.id + "." + i, text: t("svc." + s.id + "." + i) }));
        svc.appendChild(g);
      });
      svc.appendChild(MDH.el("option", { value: "other", text: t("rep.type.other") }));
      svc.value = cur;
    }
    function fillTypes() {
      var sel = $("type"), cur = sel.value; sel.textContent = "";
      sel.appendChild(MDH.el("option", { value: "", text: t("rep.choose") }));
      [["pc", "rep.type.pc"], ["phone", "rep.type.phone"], ["other", "rep.type.other"]].forEach(function (o) { sel.appendChild(MDH.el("option", { value: o[0], text: t(o[1]) })); });
      sel.value = cur;
    }
    fillServices(); fillTypes();
    document.addEventListener("mdh:lang", function () { fillServices(); fillTypes(); });

    // Pré-remplissage : le bouton « Demander ce service » ouvre #/reparation/ph (ou /it, /mt)
    function prefill() {
      var cur = MDH.current(); if (!cur || cur.view !== "reparation") return;
      var found = MDH.SERVICES.filter(function (x) { return x.id === cur.arg; })[0];
      if (found && found.device) $("type").value = found.device;
    }
    document.addEventListener("mdh:route", prefill); prefill();

    var validateAll = wireValidation(form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = form.querySelector("button[type=submit]");
      if (btn.disabled || !validateAll()) return;
      lock(btn);
      var typeLabel = $("type").selectedOptions[0].textContent;
      var svcVal = svc.value, svcLabel = svcVal && svcVal !== "other" ? t(svcVal) : (svcVal === "other" ? t("rep.type.other") : "");
      var msg = t("wa.repair", { type: typeLabel, model: $("model").value.trim(), problem: $("problem").value.trim() });
      if (svcLabel) msg += t("wa.repair.svc", { service: svcLabel });
      if ($("avail").value.trim()) msg += t("wa.repair.av", { avail: $("avail").value.trim() });
      msg += t("wa.repair.name", { name: $("name").value.trim(), phone: $("phone").value.trim() });
      var rec = $("recap"); $("recap-text").textContent = msg;
      $("recap-send").href = MDH.waLink(msg);
      rec.classList.remove("hidden"); rec.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  /* ---------- Formulaire de contact ---------- */
  function initContact() {
    var form = $("contact-form"); if (!form) return;
    var validateAll = wireValidation(form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = form.querySelector("button[type=submit]");
      if (btn.disabled || !validateAll()) return;
      lock(btn);
      var msg = t("wa.contact", { message: $("c-message").value.trim(), name: $("c-name").value.trim(), phone: $("c-phone").value.trim() });
      $("c-recap-text").textContent = msg; $("c-recap-send").href = MDH.waLink(msg);
      $("c-recap").classList.remove("hidden");
    });
  }

  document.addEventListener("mdh:ready", function () { initRepair(); initContact(); });
})();
