/* FARBWELT-START */
(function () {
  try {
    var p = location.pathname, q = new URLSearchParams(location.search);
    if (!/\/systeme\/(business-v1|personal|dashboard|bots|social|shop-raum)\//.test(p) || !document.body) return;
    var f = q.get("farbe");
    if (f !== null) { try { sessionStorage.setItem("ex-farbe-d", f); if (f === "0" || f === "alt") sessionStorage.setItem("ex-farbe", "0"); } catch (_) {} }
    else { try { f = sessionStorage.getItem("ex-farbe-d"); } catch (_) {} }
    var city = null; try { city = sessionStorage.getItem("ex-farbe"); } catch (_) {}
    // Standard: Variante B (ruhig). ?farbe=a|c = andere Varianten, ?farbe=0 oder alt = alter Look
    if (f === "0" || f === "alt" || (f === null && city === "0")) return;
    var v = /^[abc]$/.test(f || "") ? f : "b";
    if (/\/shop-raum\//.test(p)) { document.body.dataset.farbe = "1"; return; }
    document.body.classList.add("fw", "farb-" + v);
    if (/\/bots\//.test(p)) document.body.dataset.farbe = "1";
    var MAP = { finanzen: "verwaltung", erechnung: "verwaltung", kalkulation: "verwaltung", crm: "vertrieb", auftraege: "vertrieb", portal: "vertrieb", einkauf: "logistik", fuhrpark: "logistik", produktion: "produktion", projekte: "produktion", personal: "personal", lager: "lager" };
    var setDept = function () {
      var h = (location.hash || "").replace("#", "").replace(/^\//, ""), d = "";
      if (/business-v1/.test(p)) d = MAP[h] || ""; else if (/\/personal\//.test(p)) d = "personal";
      if (d) document.body.dataset.dept = d; else delete document.body.dataset.dept;
    };
    setDept(); addEventListener("hashchange", setDept);
  } catch (_) {}
})();
/* FARBWELT-ENDE */
(function () {
  const path = location.pathname;
  const inPaket3d = path.includes("/paketstadt3d");
  const onPersonal = path.includes("/personal");
  const onBotsPage = path.includes("/bots");
  const onDashboard = path.includes("/dashboard") && path.includes("/systeme/");
  const onShop = path.includes("/shop-raum");
  const root3d = inPaket3d ? "./" : "../paketstadt3d/";
  const onBiz = /\/business-v[123]\//.test(path);
  const V1 = "../business-v1/";
  // Dashboard = originales Paketstadt-Dashboard (Shop-Raum), genau wie der native Tab im 3D-Bundle
  const dashHref = onShop ? location.pathname + location.search : "../shop-raum/?from=paketstadt3d&style=A";

  function ensureLogin() {
    try {
      const cur = JSON.parse(localStorage.getItem("ep-login") || "null");
      if (!cur || !cur.ma) {
        localStorage.setItem(
          "ep-login",
          JSON.stringify({ rolle: "gf", ma: "ma17", name: "Markus B.", rollenname: "Geschäftsführung" })
        );
      }
    } catch (_) {}
  }
  ensureLogin();

  // ---------- v2: Icons + "Rein-Gefühl"-Überblendung (Tür) zwischen den Bereichen ----------
  const ICON = {
    stadt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18M5 20V10l7-5 7 5v10M9 20v-5h6v5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    lager: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9l9-5 9 5v11H3zM7 20v-7h10v7M7 16h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    dashboard: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V11M10 20V5M16 20v-6M21 20H3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    personal: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 19c.6-3.3 3-5 6-5s5.4 1.7 6 5M16 5.5a3 3 0 010 5.6M18 14c1.7.6 2.8 2.2 3 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    bots: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="8" width="16" height="11" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8V4.5M9 13h.01M15 13h.01M9.5 16.2h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="3.8" r="1.2" fill="currentColor"/></svg>',
    social: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-9.6A4 4 0 0112 8a4 4 0 017 2.4C19 15.6 12 20 12 20z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    verwaltung: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V8l7-4 7 4v12M9 20v-4h6v4M9 10h.01M12 10h.01M15 10h.01M9 13h.01M12 13h.01M15 13h.01" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    vertrieb: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 4V2M20 12h2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    logistik: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h12v10H2zM14 10h4l3 3v3h-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="7" cy="17.5" r="1.7" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17" cy="17.5" r="1.7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    produktion: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20V9l5 3V9l5 3V6h4l2 14z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M3 20h18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    uebersicht: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13" y="4" width="7" height="7" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="4" y="13" width="7" height="7" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13 16.5h7M16.5 13v7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    weitere: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="18" cy="12" r="1.8" fill="currentColor"/></svg>',
    burger: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    caret: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  const ORT = {
    stadt: ["Stadt-Zentrale", "Stadt"], lager: ["Lager", "Lager"], dashboard: ["Laden", "Dashboard"],
    personal: ["Office", "Personal"], bots: ["Bot-Zentrum", "Bots"], social: ["Social-Studio", "Social"],
    verwaltung: ["Büro & Verwaltung", "Verwaltung"], vertrieb: ["Vertrieb", "Vertrieb"], logistik: ["Einkauf & Logistik", "Logistik"],
    produktion: ["Produktion & Projekte", "Produktion"], uebersicht: ["Übersicht", "Übersicht"], weitere: ["Weitere", "Weitere"]
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gate = (function () {
    let el = null;
    function make() {
      if (el) return el;
      el = document.createElement("div");
      el.id = "exGate";
      el.setAttribute("aria-hidden", "true");
      el.innerHTML = '<span class="g-wing l"></span><span class="g-wing r"></span><div class="g-c"><span class="g-ic"></span><b></b><small>Beispieldaten</small></div>';
      (document.body || document.documentElement).appendChild(el);
      return el;
    }
    function fill(id, sub) {
      const e = make();
      const o = ORT[id] || ["", ""];
      e.dataset.id = id || "";
      e.querySelector(".g-ic").innerHTML = ICON[id] || "";
      e.querySelector("b").textContent = o[0] + (o[1] && o[1] !== o[0] ? " · " + o[1] : "");
      e.querySelector("small").textContent = sub || "Beispieldaten";
      return e;
    }
    return {
      // Tür schließt sich (Blende herein)
      show(id, dur, sub) {
        const e = fill(id, sub || "du gehst hinein …");
        e.classList.remove("open", "instant");
        if (dur === 0 || reduce) e.classList.add("instant");
        e.style.setProperty("--gd", (dur == null ? 0.4 : dur) + "s");
        void e.offsetWidth;
        e.classList.add("on");
      },
      // Tür geht auf (Blende hinaus)
      hide() {
        if (!el || !el.classList.contains("on")) return;
        el.classList.remove("instant");
        el.classList.add("open");
        setTimeout(() => el && el.classList.remove("on", "open"), reduce ? 0 : 900);
      },
      showInstant(id, sub) { this.show(id, 0, sub); }
    };
  })();
  window.exGate = gate;
  const fresh = (k, ms) => {
    try {
      const v = JSON.parse(sessionStorage.getItem(k) || "null");
      return v && Date.now() - v.ts < ms ? v : null;
    } catch (_) { return null; }
  };
  const BIZ_GROUP = { finanzen: "verwaltung", erechnung: "verwaltung", kalkulation: "verwaltung", crm: "vertrieb", auftraege: "vertrieb", portal: "vertrieb", einkauf: "logistik", fuhrpark: "logistik", produktion: "produktion", projekte: "produktion", personal: "personal", lager: "lager", uebersicht: "uebersicht", automationen: "uebersicht", ausbau: "uebersicht" };
  const bizGroup = () => "";
  const bizGroupOld = () => {
    if (/business-v[23]/.test(path)) return "uebersicht";
    const h = (location.hash || "#uebersicht").slice(1).split("/")[0];
    return BIZ_GROUP[h] || "uebersicht";
  };
  const pageKey = () =>
    inPaket3d ? null : onBiz ? bizGroup() : onBotsPage ? "bots" : onPersonal ? "personal" : (onDashboard || onShop) ? "dashboard" : path.includes("/social") ? "social" : null;
  // Ankunft: Tür öffnet sich auf der Zielseite
  {
    const inn = fresh("ex-gate", 8000);
    const out = inPaket3d ? fresh("ex-gate-out", 12000) : null;
    if (inn && !inPaket3d) {
      try { sessionStorage.removeItem("ex-gate"); } catch (_) {}
      const go = () => {
        gate.showInstant(inn.id, "du bist drin");
        setTimeout(() => gate.hide(), 260);
      };
      document.body ? go() : document.addEventListener("DOMContentLoaded", go);
    } else if (inn && inPaket3d) {
      try { sessionStorage.removeItem("ex-gate"); } catch (_) {}
    }
    if (out) {
      const go = () => {
        if (out.to === "social") {
          // v3: Social von außen = direkt ins Social-Studio, keine Stadt-Zwischenfahrt
          document.body.dataset.exTab = "social";
          gate.showInstant("social", "Social wird geöffnet …");
        } else gate.showInstant(out.from, "zurück in die Stadt …");
        setTimeout(() => gate.hide(), 9000);
      };
      document.body ? go() : document.addEventListener("DOMContentLoaded", go);
    }
  }

  if (onPersonal && (location.hash === "#/bots" || location.hash.startsWith("#/bots"))) {
    location.replace("../bots/");
    return;
  }

  // Aktiver Tab aus dem echten App-Zustand: der native (ausgeblendete) Switch bekommt von der
  // Paketstadt bei jedem Ansichtswechsel aria-selected (auch bei Klick auf Gebäude/Lager in 3D).
  function nativeView() {
    const b = document.querySelector('nav.switch button[data-view][aria-selected="true"]');
    return b ? b.getAttribute("data-view") : null;
  }
  function activeKey() {
    if (inPaket3d) {
      const st = /\bbv-st-(verwaltung|vertrieb|logistik|fertigung|personal)\b/.exec(document.body.className);
      if (st) return st[1] === "fertigung" ? "produktion" : st[1];
      const t = document.body.dataset.exTab;
      if (t && ["stadt", "lager", "dashboard", "personal", "bots", "social"].includes(t)) return t;
      if (document.body.classList.contains("ex-social-open")) return "social";
      const v = nativeView();
      if (v && items.some((i) => i.id === v)) return v;
      if (/[?&]view=lager/.test(location.search) || location.hash === "#lager") return "lager";
      return "stadt";
    }
    if (onBiz) return bizGroup();
    if (onBotsPage) return "bots";
    if (onPersonal) return "personal";
    if (onDashboard || onShop) return "dashboard";
    if (path.includes("/social")) return "social";
    if (location.hash === "#social" || document.body.classList.contains("ex-social-open")) return "social";
    if (location.hash === "#lager" || /view=lager/.test(location.search)) return "lager";
    return "stadt";
  }

  const items = [
    { id: "stadt", label: "Stadt", href: root3d + "?style=A" },
    { id: "lager", label: "Lager", href: root3d + "?style=A#lager" },
    { id: "dashboard", label: "Dashboard", href: dashHref },
    { id: "personal", label: "Personal", href: onPersonal ? "#/" : "../personal/" },
    { id: "bots", label: "Bots", href: onBotsPage ? "./" : "../bots/" },
    { id: "social", label: "Social", href: root3d + "?style=A#social" }
  ];

  // Alte Bereichs-Ids (stadt, lager, dashboard, personal, bots, social) gehören jetzt zu einem Reiter
  const GROUP_OF = { stadt: "stadt", lager: "lager", dashboard: "weitere", personal: "personal", bots: "weitere", social: "weitere" };
  function setActive(root, key) {
    const g = GROUP_OF[key] || key;
    root.querySelectorAll("a.ex-tab").forEach((a) => {
      const on = a.getAttribute("data-ex-tab") === g;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    root.querySelectorAll("a[data-ex-legacy]").forEach((a) => a.classList.toggle("cur", a.getAttribute("data-ex-legacy") === key));
    const grp = GROUPS.find((x) => x.id === g);
    const bl = root.querySelector(".ex-bl");
    if (bl) bl.textContent = grp ? grp.label : "";
    root.querySelectorAll("details.ex-mg").forEach((d) => { if (d.getAttribute("data-g") === g) d.open = true; });
    const on = root.querySelector("a.ex-tab.active");
    if (on && on.scrollIntoView && !root.classList.contains("ex-biz")) on.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }
  function markCurrentLinks(root) {
    const here = location.pathname + location.hash;
    root.querySelectorAll("a.ex-dd-i").forEach((a) => {
      let u; try { u = new URL(a.href, location.href); } catch (_) { return; }
      const on = u.pathname + u.hash === here || (u.pathname === location.pathname && !u.hash && !location.hash && !/business-v1/.test(u.pathname));
      a.classList.toggle("here", on);
    });
  }

  // ---------- Struktur: 5 Abteilungen wie in der Stadt, dazu Lager und Übersicht ----------
  const innen = () => {
    let v = null;
    try { v = new URLSearchParams(location.search).get("innen") || sessionStorage.getItem("ex-innen"); } catch (_) {}
    return v === "1" || v === "3" ? v : "2";
  };
  const hall = (cid, key) => root3d + "?style=A&innen=" + innen() + "&halle=" + cid + (key ? "&punkt=" + key : "");
  const GROUPS = [
    { id: "stadt", label: "Stadt", legacy: "stadt", href: root3d + "?style=A&innen=" + innen() },
    { id: "verwaltung", label: "Verwaltung", cid: "verwaltung", sub: [
      { t: "Buchhaltung", d: "Belege ordnen, buchen, DATEV vorbereiten", key: "buchhaltung" },
      { t: "Finanz-Cockpit", d: "Liquidität und offene Posten im Blick", key: "finanzen" },
      { t: "Kalkulation", d: "Was bleibt an einem Auftrag übrig?", key: "kalkulation" },
      { t: "E-Rechnung", d: "Rechnungen empfangen und versenden", key: "erechnung" }
    ] },
    { id: "vertrieb", label: "Vertrieb", cid: "vertrieb", sub: [
      { t: "Anfrage", d: "Eine Anfrage kommt rein und wird zum Lead", key: "anfrage" },
      { t: "Pipeline", d: "Leads wandern bis zum Abschluss", key: "pipeline" },
      { t: "Angebote", d: "Angebot erstellen und versenden", key: "angebote" },
      { t: "Auftrag", d: "Aus dem Angebot wird ein Auftrag", key: "auftrag" },
      { t: "Rechnung", d: "E-Rechnung geht automatisch raus", key: "rechnung" }
    ] },
    { id: "logistik", label: "Einkauf & Logistik", cid: "logistik", sub: [
      { t: "Einkauf", d: "Bestellungen und Lieferanten", key: "einkauf" },
      { t: "Lager", d: "Bestände, Wareneingang, Kommissionierung", key: "lagerstation" },
      { t: "Fuhrpark", d: "Fahrzeuge, Kosten je km, Abschreibung", key: "fuhrpark" },
      { t: "Touren", d: "Live-Karte mit Stopps und Ankunftszeit", key: "touren" }
    ] },
    { id: "produktion", label: "Produktion", cid: "fertigung", sub: [
      { t: "PPS / MES", d: "Maschinen und Aufträge laufen", key: "pps" },
      { t: "MES-Wand", d: "Auslastung auf einen Blick", key: "mes" },
      { t: "Projektboard", d: "Großaufträge mit Meilensteinen", key: "projekte" }
    ] },
    { id: "personal", label: "Personal", cid: "personal", sub: [
      { t: "Stempeluhr", d: "Kommen und Gehen", key: "stempel" },
      { t: "Schichtplan", d: "Wer arbeitet wann", key: "schicht" },
      { t: "Urlaub", d: "Anträge, Freigabe, Vertretung", key: "urlaub" },
      { t: "Akten & Team", d: "Mitarbeiterakten an einem Ort", key: "mitarbeiter" }
    ] },
    { id: "lager", label: "Lager", legacy: "lager", href: root3d + "?style=A&innen=" + innen() + "#lager" },
    { id: "weitere", label: "Weitere", menuOnly: true, sub: [
      { t: "Laden", d: "Bestellungen und Retouren des Shops", legacy: "dashboard", href: dashHref },
      { t: "Social Media", d: "Kanäle, Beiträge, Werbung", legacy: "social", href: root3d + "?style=A#social" },
      { t: "Marktplatz-Hub", d: "Produkte einmal anlegen, auf Amazon, eBay & Co. verkaufen", mp: true, href: root3d + "?style=A&raum=marktplatz" },
      { t: "Bots & Assistenten", d: "Was die KI-Assistenten erledigen", legacy: "bots", href: onBotsPage ? "./" : "../bots/" }
    ] }
  ];

  // Alter Klick-Handler der sechs Bereiche (3D-Fahrt, Tür-Überblendung), unverändert in der Wirkung
  function legacyClick(e, it, a, wrap) {
    if (it.id === "bots" || it.id === "personal") ensureLogin();
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    if (inPaket3d && window.paketstadt && window.paketstadt.enter && !/[?&]capture/.test(location.search)) {
      e.preventDefault();
      setActive(wrap, it.id);
      document.body.dataset.exTab = it.id;
      window.paketstadt.enter(it.id);
      return;
    }
    if (!inPaket3d) {
      const from = onBiz ? null : pageKey();
      if (from === it.id) return;
      e.preventDefault();
      setActive(wrap, it.id);
      const to3d = it.id === "stadt" || it.id === "lager" || it.id === "social";
      try {
        if (to3d && from && from !== "social") sessionStorage.setItem("ex-gate-out", JSON.stringify({ from, to: it.id, ts: Date.now() }));
        else sessionStorage.setItem("ex-gate", JSON.stringify({ id: it.id, ts: Date.now() }));
      } catch (_) {}
      const toSocial = it.id === "social";
      gate.show(to3d && !toSocial && from && from !== "social" ? from : it.id, 0.36, to3d && !toSocial ? "zurück in die Stadt …" : "du gehst hinein …");
      const href = to3d ? root3d + "?style=A" + (from && from !== "social" ? "" : it.id === "stadt" ? "" : "#" + it.id) : a.href;
      setTimeout(() => (location.href = href), reduce ? 0 : 380);
      return;
    }
    if (inPaket3d && (it.id === "stadt" || it.id === "lager" || it.id === "dashboard")) {
      e.preventDefault();
      closeSocial();
      const api = window.paketstadt;
      if (it.id === "dashboard") {
        const nb = document.querySelector('nav.switch button[data-view="dashboard"]');
        setActive(wrap, "dashboard");
        if (nb && api && !/[?&]capture/.test(location.search)) nb.click();
        else location.href = it.href;
        return;
      }
      try {
        if (api && api.ops && api.ops.setMode && document.body.classList.contains("ops-full")) api.ops.setMode("3d");
        if (api && api.setView) api.setView(it.id);
        else location.href = it.href;
      } catch (_) {
        location.href = it.href;
      }
      setActive(wrap, it.id);
      return;
    }
    if (inPaket3d && it.id === "social") {
      e.preventDefault();
      document.getElementById("exSocialTab")?.click();
      setActive(wrap, "social");
      return;
    }
  }
  // Alle übrigen Ziele (2D-Ansichten): direkt hin, mit Tür-Überblendung; gleiche Seite = nur Sprung
  function plainGo(e, a, gid) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    if (/\/personal\/|\/bots\//.test(a.getAttribute("href") || "")) ensureLogin();
    let u;
    try { u = new URL(a.href, location.href); } catch (_) { return; }
    closeMenus();
    if (u.pathname === location.pathname && u.search === location.search) return;
    e.preventDefault();
    try { sessionStorage.setItem("ex-gate", JSON.stringify({ id: gid, ts: Date.now() })); } catch (_) {}
    gate.show(gid, 0.36, "du gehst hinein …");
    setTimeout(() => (location.href = a.href), reduce ? 0 : 380);
  }
  let wrapRef = null;
  function mkLink(a, spec, gid) {
    a.href = spec.cid ? hall(spec.cid, spec.key) : spec.href || "#";
    if (spec.legacy) a.setAttribute("data-ex-legacy", spec.legacy);
    if (spec.cid) a.setAttribute("data-ex-halle", spec.cid + (spec.key ? ":" + spec.key : ""));
    a.addEventListener("click", (e) => {
      if (spec.menuOnly) { e.preventDefault(); a.parentElement.querySelector(".ex-caret")?.click(); return; }
      if (spec.cid) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        closeMenus();
        if (inPaket3d && window.paketstadt && window.paketstadt.halle && !/[?&]capture/.test(location.search)) {
          e.preventDefault();
          if (window.paketstadt.halle(spec.cid, spec.key)) { setActive(wrapRef, gid); return; }
        }
        plainGo(e, a, gid);
        return;
      }
      if (spec.mp) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        closeMenus();
        const P = window.paketstadt, s = P && P.state && P.state();
        if (inPaket3d && window.__mpOpen && s && !s.stage && s.view === "stadt" && !s.fenster) { e.preventDefault(); window.__mpOpen(); return; }
        plainGo(e, a, gid);
        return;
      }
      if (spec.legacy) { closeMenus(); legacyClick(e, { id: spec.legacy, href: spec.href }, a, wrapRef); }
      else plainGo(e, a, gid);
    });
  }
  function closeMenus() {
    if (!wrapRef) return;
    wrapRef.querySelectorAll(".ex-dd.on").forEach((d) => d.classList.remove("on"));
    wrapRef.querySelectorAll(".ex-tw.open").forEach((d) => d.classList.remove("open"));
    wrapRef.querySelector(".ex-menu")?.classList.remove("on");
    wrapRef.querySelector(".ex-burger")?.setAttribute("aria-expanded", "false");
    document.body.classList.remove("ex-menu-open");
  }

  function buildNav() {
    let wrap = document.getElementById("exPaketNav");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "exPaketNav";
      wrap.setAttribute("role", "navigation");
      wrap.setAttribute("aria-label", "Bereiche");
      wrap.innerHTML =
        '<div class="ex-nav-shell"><button type="button" class="ex-burger" aria-expanded="false" aria-controls="exMenu">' + ICON.burger + '<span class="ex-bt">Menü</span><span class="ex-bl"></span></button><span class="ex-nav-fade l" aria-hidden="true"></span><div class="ex-nav-scroll" role="tablist"></div><span class="ex-nav-fade r" aria-hidden="true"></span></div><div class="ex-menu" id="exMenu"></div>';
      wrapRef = wrap;
      if (onBiz) {
        wrap.classList.add("ex-biz");
        document.body.classList.add("ex-biz");
        document.body.insertBefore(wrap, document.body.firstChild);
      } else document.body.appendChild(wrap);
      const scroll = wrap.querySelector(".ex-nav-scroll");
      const menu = wrap.querySelector(".ex-menu");
      GROUPS.forEach((g) => {
        const tw = document.createElement("span");
        tw.className = "ex-tw";
        const a = document.createElement("a");
        a.className = "ex-tab";
        a.setAttribute("role", "tab");
        a.setAttribute("data-ex-tab", g.id);
        a.innerHTML = (ICON[g.id] || "") + "<span>" + g.label + "</span>";
        a.setAttribute("aria-label", g.label);
        mkLink(a, { href: g.href || (g.sub && g.sub[0] && g.sub[0].href) || "#", legacy: g.legacy, cid: g.cid, menuOnly: g.menuOnly }, g.id);
        tw.appendChild(a);
        scroll.appendChild(tw);
        // Mobile-Menü: je Bereich eine Gruppe
        if (g.sub) {
          const dd = document.createElement("div");
          dd.className = "ex-dd";
          dd.setAttribute("data-g", g.id);
          const mkSubs = (host) => {
            g.sub.forEach((sp) => {
              const l = document.createElement("a");
              l.className = "ex-dd-i";
              l.innerHTML = "<b>" + sp.t + "</b><small>" + sp.d + "</small>";
              mkLink(l, g.cid ? Object.assign({ cid: g.cid }, sp) : sp, g.id);
              host.appendChild(l);
            });
          };
          mkSubs(dd);
          wrap.appendChild(dd);
          const caret = document.createElement("button");
          caret.type = "button";
          caret.className = "ex-caret";
          caret.setAttribute("aria-label", g.label + ": Unterpunkte");
          caret.setAttribute("aria-haspopup", "true");
          caret.innerHTML = ICON.caret;
          tw.appendChild(caret);
          const place = () => {
            const wr = wrap.getBoundingClientRect(), tr = tw.getBoundingClientRect();
            const w = Math.max(300, dd.offsetWidth || 300);
            dd.style.left = Math.max(0, Math.min(tr.left - wr.left - 8, wr.width - w)) + "px";
          };
          let t = 0;
          const open = () => {
            clearTimeout(t);
            wrap.querySelectorAll(".ex-dd.on").forEach((d) => d !== dd && d.classList.remove("on"));
            wrap.querySelectorAll(".ex-tw.open").forEach((d) => d !== tw && d.classList.remove("open"));
            if (!dd.classList.contains("on")) dd._openedAt = Date.now();
            dd.classList.add("on");
            tw.classList.add("open");
            place();
          };
          const close = () => { t = setTimeout(() => { dd.classList.remove("on"); tw.classList.remove("open"); }, 140); };
          caret.addEventListener("click", (e) => { e.stopPropagation(); /* gerade per Hover geöffnet: Klick lässt das Menü offen statt es sofort wieder zu schließen */ dd.classList.contains("on") && Date.now() - (dd._openedAt || 0) > 600 ? (dd.classList.remove("on"), tw.classList.remove("open")) : open(); });
          if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
            tw.addEventListener("mouseenter", open);
            tw.addEventListener("mouseleave", close);
            dd.addEventListener("mouseenter", () => clearTimeout(t));
            dd.addEventListener("mouseleave", close);
          }
          tw.addEventListener("focusin", open);
          dd.addEventListener("focusin", () => clearTimeout(t));
          // Mobile-Menü
          const det = document.createElement("details");
          det.className = "ex-mg";
          det.setAttribute("data-g", g.id);
          const sm = document.createElement("summary");
          sm.innerHTML = (ICON[g.id] || "") + "<span>" + g.label + "</span>";
          det.appendChild(sm);
          const box = document.createElement("div");
          box.className = "ex-mg-b";
          mkSubs(box);
          det.appendChild(box);
          menu.appendChild(det);
        } else {
          const l = document.createElement("a");
          l.className = "ex-ml";
          l.innerHTML = (ICON[g.id] || "") + "<span>" + g.label + " <small>3D-Übersicht</small></span>";
          mkLink(l, { href: g.href, legacy: g.legacy, cid: g.cid }, g.id);
          menu.insertBefore(l, menu.firstChild);
        }
      });
      const burger = wrap.querySelector(".ex-burger");
      burger.addEventListener("click", (e) => {
        e.stopPropagation();
        const on = !menu.classList.contains("on");
        closeMenus();
        if (on) {
          menu.classList.add("on");
          burger.setAttribute("aria-expanded", "true");
          document.body.classList.add("ex-menu-open");
        }
      });
      document.addEventListener("click", (e) => { if (!wrap.contains(e.target)) closeMenus(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenus(); });
      if (onBiz) window.addEventListener("hashchange", () => { setActive(wrap, activeKey()); markCurrentLinks(wrap); });
      markCurrentLinks(wrap);
    }
    document.body.classList.add("ex-paket-nav-on");
    if (inPaket3d) document.body.classList.add("ex-has-native-switch");
    setActive(wrap, activeKey());
    return wrap;
  }

  function closeSocial() {
    if (!document.body.classList.contains("ex-social-open")) return;
    const btn = document.getElementById("exSocialClose");
    if (btn) btn.click();
    document.body.classList.remove("ex-social-open");
    const panel = document.getElementById("exSocialPanel");
    if (panel) {
      panel.classList.remove("open");
      panel.setAttribute("aria-hidden", "true");
    }
  }

  const nav = buildNav();

  // Intercept native switch (hidden) for bots/dashboard if somehow clicked
  if (inPaket3d) {
    document.addEventListener(
      "click",
      (e) => {
        const b = e.target.closest && e.target.closest("nav.switch button[data-view]");
        if (!b) return;
        const v = b.getAttribute("data-view");
        if (v === "bots") {
          e.preventDefault();
          e.stopPropagation();
          ensureLogin();
          location.href = "../bots/";
        } else if (v === "personal") {
          e.preventDefault();
          e.stopPropagation();
          ensureLogin();
          location.href = "../personal/";
        }
      },
      true
    );

    let lastKey = null;
    const sync = () => {
      const k = activeKey();
      if (k === lastKey) return;
      lastKey = k;
      setActive(nav, k);
    };
    const obs = new MutationObserver(sync);
    obs.observe(document.body, { attributes: true, attributeFilter: ["class", "data-ex-tab"] });
    const sw = document.querySelector("nav.switch");
    if (sw) obs.observe(sw, { subtree: true, attributes: true, attributeFilter: ["aria-selected"] });
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);

    function applyHash() {
      const h = location.hash.replace("#", "");
      if ((h === "social" || h === "lager") && window.paketstadt && window.paketstadt.enter) {
        window.paketstadt.enter(h);
        setActive(nav, h);
      } else if (h === "social") document.getElementById("exSocialTab")?.click();
      else if (h === "lager" || h === "stadt") {
        try {
          window.paketstadt && window.paketstadt.setView && window.paketstadt.setView(h);
        } catch (_) {}
        setActive(nav, h || "stadt");
      } else if (h === "dashboard") document.querySelector('#exPaketNav a[data-ex-legacy="dashboard"]')?.click();
    }
    window.addEventListener("hashchange", applyHash);
    if (location.hash) setTimeout(applyHash, 500);

    // Zoom + marker
    (function zoom() {
      let n = 0;
      const t = setInterval(() => {
        n++;
        if (!window.paketstadt && n < 80) return;
        clearInterval(t);
        if (!window.paketstadt || document.getElementById("exZoomHelp")) return;
        const box = document.createElement("div");
        box.id = "exZoomHelp";
        box.innerHTML =
          '<button type="button" data-z="in" aria-label="Reinzoomen">+</button>' +
          '<button type="button" data-z="out" aria-label="Rauszoomen">−</button>' +
          '<button type="button" class="ex-zoom-back" data-z="back" aria-label="Zurück">Zurück</button>';
        document.body.appendChild(box);
        const canvas = document.getElementById("c");
        function wheel(delta) {
          if (!canvas) return;
          const r = canvas.getBoundingClientRect();
          canvas.dispatchEvent(
            new WheelEvent("wheel", {
              bubbles: true,
              cancelable: true,
              clientX: r.left + r.width / 2,
              clientY: r.top + r.height / 2,
              deltaY: delta
            })
          );
        }
        box.addEventListener("click", (e) => {
          const z = e.target.getAttribute("data-z");
          if (z === "in") wheel(-140);
          else if (z === "out") wheel(140);
          else if (z === "back") {
            try {
              window.paketstadt.setView("stadt");
            } catch (_) {}
            document.getElementById("backBtn")?.click();
            setActive(nav, "stadt");
          }
        });
      }, 100);
    })();

    // Social als Ort in der Stadt: Pin hängt am Laden-Gebäude (folgt dem nativen 3D-Label bei Drehen/Zoomen)
    if (!document.getElementById("exSocialPin")) {
      const pin = document.createElement("button");
      pin.id = "exSocialPin";
      pin.type = "button";
      pin.className = "lbl";
      pin.setAttribute("aria-label", "Social Media öffnen (Beispieldaten)");
      pin.innerHTML = '<i></i>Social<span class="go">· Kanäle &amp; Ads</span>';
      pin.addEventListener("click", () => document.getElementById("exSocialTab")?.click());
      document.body.appendChild(pin);
      let ladenEl = null;
      const findLaden = () => {
        if (ladenEl && ladenEl.isConnected) return ladenEl;
        ladenEl = [...document.querySelectorAll("#labels .lbl")].find((e) => /^Laden/.test(e.textContent.trim())) || null;
        return ladenEl;
      };
      const follow = () => {
        const l = findLaden();
        const vis = l && !l.classList.contains("hidden") && getComputedStyle(l).display !== "none" &&
          !document.body.classList.contains("ops-full") && !document.body.classList.contains("ex-social-open");
        if (vis) {
          const r = l.getBoundingClientRect();
          pin.style.left = r.left + r.width / 2 + "px";
          pin.style.top = r.bottom + 40 + "px";
        }
        pin.classList.toggle("ex-off", !vis);
        requestAnimationFrame(follow);
      };
      requestAnimationFrame(follow);
    }
  }
})();
