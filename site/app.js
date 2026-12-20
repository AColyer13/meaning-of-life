/* The Meaning of Life — client router, search, and findings explorer. Content is inserted as HTML from the build, never as user input. */
(function () {
  const S = window.SITE;
  const $ = (id) => document.getElementById(id);
  const main = $("main");
  const nav = $("nav");
  const menuBtn = $("menu-btn");
  const themeBtn = $("theme-btn");

  const store = {
    get(k, def) {
      try {
        const v = localStorage.getItem("mol:" + k);
        if (v != null) return JSON.parse(v);
      } catch {}
      return def;
    },
    set(k, v) {
      try { localStorage.setItem("mol:" + k, JSON.stringify(v)); } catch {}
    }
  };

  function applyTheme(theme) {
    if (theme === "light" || theme === "dark") document.documentElement.setAttribute("data-theme", theme);
    else document.documentElement.removeAttribute("data-theme");
    const dark = theme === "dark" || (theme !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    themeBtn.textContent = dark ? "Light" : "Dark";
    themeBtn.setAttribute("aria-pressed", dark ? "true" : "false");
  }

  applyTheme(store.get("theme", ""));
  themeBtn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    const darkNow = current === "dark" || (!current && window.matchMedia("(prefers-color-scheme: dark)").matches);
    const next = darkNow ? "light" : "dark";
    store.set("theme", next);
    applyTheme(next);
  });

  menuBtn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  });

  function parseRoute() {
    let h = "";
    try { h = decodeURIComponent((location.hash || "#/").replace(/^#/, "")); } catch { h = "/"; }
    if (!h || h === "/" || h === "main") return { view: "overview" };
    const parts = h.replace(/^\//, "").split("/").filter(Boolean);
    const view = parts[0] || "overview";
    if (view === "wiki" && parts[1]) return { view: "wiki", slug: parts[1] };
    if (view === "finding" && parts[1]) return { view: "finding", id: parts[1] };
    return { view, q: parts[1] || "" };
  }

  function setNav(view) {
    const map = {
      overview: "overview",
      religious: "religious",
      philosophical: "philosophical",
      scientific: "scientific",
      wiki: "wiki",
      sources: "wiki",
      concepts: "wiki",
      entities: "wiki",
      syntheses: "wiki",
      findings: "findings",
      finding: "findings",
      search: "search",
      brief: "brief",
      index: "wiki"
    };
    const current = map[view] || view;
    nav.querySelectorAll("a[data-v]").forEach((a) => {
      if (a.getAttribute("data-v") === current) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    nav.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function pageBySlug(slug) {
    return (S.pages || []).find((p) => p.slug === slug);
  }

  function findingById(id) {
    return (S.findings || []).find((f) => f.id === id);
  }

  function catalog(kind) {
    return (S.pages || []).filter((p) => p.kind === kind);
  }

  function listingHtml(pages) {
    if (!pages.length) return "<p class=\"sub\">No pages in this list.</p>";
    return "<ul class=\"listing\">" + pages.map((p) =>
      "<li><a href=\"#/wiki/" + encodeURIComponent(p.slug) + "\"><span class=\"l-side\"><span class=\"l-date\">" +
      esc(p.kind) + "</span><span class=\"l-day\">" + esc(p.slug) + "</span></span><span><p class=\"l-main\">" +
      esc(p.title) + "</p><p class=\"l-sub\">" + esc(p.summary || "") + "</p></span></a></li>"
    ).join("") + "</ul>";
  }

  function filterBar(idPrefix, kinds) {
    return "<div class=\"filters\">" +
      "<div class=\"l-filter\"><label for=\"" + idPrefix + "-q\">Filter</label>" +
      "<input id=\"" + idPrefix + "-q\" type=\"search\" autocomplete=\"off\" placeholder=\"A word, name, or claim\"></div>" +
      "<div class=\"l-filter\"><label for=\"" + idPrefix + "-k\">Category</label>" +
      "<select id=\"" + idPrefix + "-k\"><option value=\"\">All categories</option>" +
      kinds.map((k) => "<option value=\"" + esc(k) + "\">" + esc(k) + "</option>").join("") +
      "</select></div></div>";
  }

  function bindCatalog(idPrefix, pages) {
    const q = $(idPrefix + "-q");
    const k = $(idPrefix + "-k");
    const out = $(idPrefix + "-list");
    const count = $(idPrefix + "-count");
    function draw() {
      const needle = (q.value || "").trim().toLowerCase();
      const kind = k.value;
      const hit = pages.filter((p) => {
        if (kind && p.kind !== kind) return false;
        if (!needle) return true;
        return (p.title + " " + p.slug + " " + p.summary + " " + p.text).toLowerCase().includes(needle);
      });
      count.textContent = hit.length + " of " + pages.length + " pages";
      out.innerHTML = listingHtml(hit);
    }
    q.addEventListener("input", draw);
    k.addEventListener("change", draw);
    draw();
  }

  function renderOverview() {
    const o = S.overview;
    main.innerHTML =
      "<section class=\"slab band\"><div class=\"wrap\">" +
      "<p class=\"dateline\">Research wiki · " + esc(S.meta.built) + "</p>" +
      "<h1 class=\"a-h\" tabindex=\"-1\">" + esc(o.title) + "</h1>" +
      "<p class=\"a-lede\">" + esc(o.lede) + "</p>" +
      "</div></section>" +
      "<section class=\"band\"><div class=\"wrap\">" +
      "<div class=\"stats\">" +
      o.stats.map((s) => "<div><b>" + esc(s.n) + "</b><span>" + esc(s.label) + "</span></div>").join("") +
      "</div>" +
      "<h2>The locked questions</h2>" +
      "<p class=\"sub\">Each question is closed only by sentences, counts, or estimates read in the named primary. The wiki pages keep the locators.</p>" +
      "<ol class=\"prose\">" + o.questions.map((q) => "<li>" + q.html + "</li>").join("") + "</ol>" +
      "</div></section>" +
      "<section class=\"band alt\"><div class=\"wrap\">" +
      "<h2>Where the research supports a section</h2>" +
      "<div class=\"cards\">" +
      o.sections.map((s) =>
        "<article><h3>" + esc(s.title) + "</h3><p>" + esc(s.blurb) + "</p>" +
        "<a class=\"more\" href=\"#/" + esc(s.route) + "\">Open " + esc(s.title) + "</a></article>"
      ).join("") +
      "</div>" +
      "<p class=\"note\" style=\"margin-top:1.4em\">" + esc(o.limit) + "</p>" +
      "</div></section>" +
      "<section class=\"band\"><div class=\"wrap\">" +
      "<h2>Start from the wiki</h2>" +
      "<p class=\"sub\">The catalog, the brief synthesis, and the findings ledger are the working record.</p>" +
      "<div class=\"daynav\">" +
      "<a class=\"btn\" href=\"#/index\">Wiki index</a>" +
      "<a class=\"btn\" href=\"#/brief\">Research brief</a>" +
      "<a class=\"btn\" href=\"#/findings\">Findings ledger</a>" +
      "<a class=\"btn\" href=\"#/wiki/meaning-of-life-brief\">Brief synthesis</a>" +
      "</div></div></section>";
  }

  function renderSection(key) {
    const sec = S.sections[key];
    if (!sec) return renderMissing("That section is not in this site.");
    main.innerHTML =
      "<section class=\"slab band\"><div class=\"wrap\">" +
      "<p class=\"dateline\">" + esc(sec.kicker) + "</p>" +
      "<h1 class=\"a-h\" tabindex=\"-1\">" + esc(sec.title) + "</h1>" +
      "<p class=\"a-lede\">" + esc(sec.lede) + "</p>" +
      "</div></section>" +
      "<section class=\"band\"><div class=\"wrap\">" +
      "<p class=\"sub\">" + esc(sec.note) + "</p>" +
      "<div class=\"cards\">" +
      sec.cards.map((c) =>
        "<article><h3>" + esc(c.title) + "</h3><p>" + esc(c.thesis) + "</p>" +
        "<a class=\"more\" href=\"#/wiki/" + encodeURIComponent(c.slug) + "\">Read the wiki page</a></article>"
      ).join("") +
      "</div></div></section>" +
      "<section class=\"band alt\"><div class=\"wrap\"><div class=\"prose\">" + sec.html + "</div></div></section>";
  }

  function renderWikiHome() {
    const kinds = ["source", "concept", "entity", "synthesis", "index", "brief", "log"];
    const pages = S.pages.filter((p) => kinds.includes(p.kind) || p.kind === "readme");
    main.innerHTML =
      "<section class=\"band\"><div class=\"wrap\">" +
      "<h1 tabindex=\"-1\">Wiki</h1>" +
      "<p class=\"sub\">Sources, concepts, entities, and syntheses compiled from <code>research/wiki/</code>, plus the briefs and the catalog.</p>" +
      "<div class=\"daynav\" style=\"margin:12px 0 8px\">" +
      "<a class=\"btn\" href=\"#/index\">Index</a>" +
      "<a class=\"btn\" href=\"#/sources\">Sources</a>" +
      "<a class=\"btn\" href=\"#/concepts\">Concepts</a>" +
      "<a class=\"btn\" href=\"#/entities\">Entities</a>" +
      "<a class=\"btn\" href=\"#/syntheses\">Syntheses</a>" +
      "</div>" +
      filterBar("w", ["source", "concept", "entity", "synthesis", "index", "brief", "log", "readme"]) +
      "<p id=\"w-count\" class=\"sub\" role=\"status\" aria-live=\"polite\"></p>" +
      "<div id=\"w-list\"></div></div></section>";
    bindCatalog("w", pages);
  }

  function renderKind(kind, title, blurb) {
    const pages = catalog(kind);
    main.innerHTML =
      "<section class=\"band\"><div class=\"wrap\">" +
      "<p class=\"crumb\"><a href=\"#/wiki\">Wiki</a></p>" +
      "<h1 tabindex=\"-1\">" + esc(title) + "</h1>" +
      "<p class=\"sub\">" + esc(blurb) + "</p>" +
      filterBar("k", [kind]) +
      "<p id=\"k-count\" class=\"sub\" role=\"status\" aria-live=\"polite\"></p>" +
      "<div id=\"k-list\"></div></div></section>";
    bindCatalog("k", pages);
  }

  function renderWikiPage(slug) {
    const p = pageBySlug(slug);
    if (!p) return renderMissing("No wiki page is registered for “" + slug + "”.");
    main.innerHTML =
      "<section class=\"band\"><div class=\"wrap\">" +
      "<p class=\"crumb\"><a href=\"#/wiki\">Wiki</a> · " + esc(p.kind) + " · " + esc(p.slug) + "</p>" +
      "<article class=\"prose\">" + p.html + "</article>" +
      "</div></section>";
  }

  function renderDoc(slug, crumb) {
    const p = pageBySlug(slug);
    if (!p) return renderMissing("That document is not in the build.");
    main.innerHTML =
      "<section class=\"band\"><div class=\"wrap\">" +
      "<p class=\"crumb\">" + crumb + "</p>" +
      "<article class=\"prose\">" + p.html + "</article>" +
      "</div></section>";
  }

  function renderFindings() {
    const rows = S.findings;
    main.innerHTML =
      "<section class=\"band\"><div class=\"wrap\">" +
      "<h1 tabindex=\"-1\">Findings ledger</h1>" +
      "<p class=\"sub\">Every row of <code>research/findings.tsv</code>. Status is the ledger status. The wiki gate for each id is on the synthesis inventory.</p>" +
      "<div class=\"filters\">" +
      "<div class=\"l-filter\"><label for=\"f-q\">Search claims</label>" +
      "<input id=\"f-q\" type=\"search\" autocomplete=\"off\" placeholder=\"A name, number, or phrase\"></div>" +
      "<div class=\"l-filter\"><label for=\"f-st\">Status</label>" +
      "<select id=\"f-st\"><option value=\"\">All statuses</option>" +
      "<option value=\"kept\">kept</option><option value=\"dropped\">dropped</option>" +
      "<option value=\"supersedes\">supersedes</option><option value=\"contested\">contested</option></select></div>" +
      "<div class=\"l-filter\"><label for=\"f-qn\">Brief question</label>" +
      "<select id=\"f-qn\"><option value=\"\">All questions</option>" +
      [1, 2, 3, 4, 5, 6, 7, 8].map((n) => "<option value=\"" + n + "\">Question " + n + "</option>").join("") +
      "</select></div>" +
      "<div class=\"l-filter\"><label for=\"f-tier\">Source tier</label>" +
      "<select id=\"f-tier\"><option value=\"\">All tiers</option>" +
      Array.from(new Set(rows.map((r) => r.source_tier))).sort().map((t) =>
        "<option value=\"" + esc(t) + "\">" + esc(t) + "</option>"
      ).join("") +
      "</select></div></div>" +
      "<p id=\"f-count\" class=\"sub\" role=\"status\" aria-live=\"polite\"></p>" +
      "<div class=\"findings-wrap\"><table class=\"findings-table\"><thead><tr>" +
      "<th>Id</th><th>Status</th><th>Q</th><th>Claim</th><th>Locator</th><th>Tier</th>" +
      "</tr></thead><tbody id=\"f-body\"></tbody></table></div>" +
      "</div></section>";

    const q = $("f-q"), st = $("f-st"), qn = $("f-qn"), tier = $("f-tier");
    const body = $("f-body"), count = $("f-count");
    function draw() {
      const needle = (q.value || "").trim().toLowerCase();
      const hit = rows.filter((r) => {
        if (st.value === "supersedes" && !String(r.status).startsWith("supersedes")) return false;
        if (st.value && st.value !== "supersedes" && r.status !== st.value) return false;
        if (qn.value && String(r.question_n) !== qn.value) return false;
        if (tier.value && r.source_tier !== tier.value) return false;
        if (!needle) return true;
        return (r.id + " " + r.claim + " " + r.locator + " " + r.note + " " + r.source_url).toLowerCase().includes(needle);
      });
      count.textContent = hit.length + " of " + rows.length + " rows";
      body.innerHTML = hit.map((r) =>
        "<tr><td><a href=\"#/finding/" + encodeURIComponent(r.id) + "\">" + esc(r.id) + "</a></td>" +
        "<td><span class=\"badge\" data-c=\"" + esc(String(r.status).split(":")[0]) + "\">" + esc(r.status) + "</span></td>" +
        "<td>" + esc(r.question_n) + "</td>" +
        "<td class=\"claim\">" + esc(r.claim) + "</td>" +
        "<td>" + esc(r.locator) + "</td>" +
        "<td>" + esc(r.source_tier) + "</td></tr>"
      ).join("");
    }
    q.addEventListener("input", draw);
    st.addEventListener("change", draw);
    qn.addEventListener("change", draw);
    tier.addEventListener("change", draw);
    draw();
  }

  function renderFinding(id) {
    const r = findingById(id);
    if (!r) return renderMissing("No ledger row has id “" + id + "”.");
    const wiki = (S.inventory && S.inventory[id]) || null;
    main.innerHTML =
      "<section class=\"band\"><div class=\"wrap\">" +
      "<p class=\"crumb\"><a href=\"#/findings\">Findings</a> · " + esc(r.id) + "</p>" +
      "<h1 tabindex=\"-1\">" + esc(r.id) + "</h1>" +
      "<p><span class=\"badge\" data-c=\"" + esc(String(r.status).split(":")[0]) + "\">" + esc(r.status) + "</span> " +
      "cycle " + esc(r.cycle) + " · question " + esc(r.question_n) + " · " + esc(r.source_tier) + "</p>" +
      "<div class=\"prose\"><p>" + esc(r.claim) + "</p>" +
      "<p><b>Locator.</b> " + esc(r.locator) + "</p>" +
      "<p><b>Note.</b> " + esc(r.note) + "</p>" +
      "<p><b>Source URL.</b> " + (r.source_url ? "<a href=\"" + esc(r.source_url) + "\" rel=\"noopener noreferrer\">" + esc(r.source_url) + "</a>" : "—") + "</p>" +
      (wiki ? "<p><b>Wiki gate.</b> " + esc(wiki.gate) + " on <a href=\"#/wiki/" + encodeURIComponent(wiki.page) + "\">" + esc(wiki.page) + "</a>.</p>" : "") +
      "</div></div></section>";
  }

  function renderSearch() {
    main.innerHTML =
      "<section class=\"band search-band\"><div class=\"wrap\">" +
      "<h1 tabindex=\"-1\">Search</h1>" +
      "<p class=\"sub\">Full-text search across wiki pages, briefs, and ledger claims. Nothing is sent to a server.</p>" +
      "<label class=\"sr\" for=\"s-q\">Search the site</label>" +
      "<input id=\"s-q\" type=\"search\" autocomplete=\"off\" placeholder=\"Frankl, vanity, .258, family, Nagel…\">" +
      "<div class=\"filters\"><div class=\"l-filter\"><label for=\"s-k\">Category</label>" +
      "<select id=\"s-k\"><option value=\"\">All categories</option>" +
      "<option value=\"source\">source</option><option value=\"concept\">concept</option>" +
      "<option value=\"entity\">entity</option><option value=\"synthesis\">synthesis</option>" +
      "<option value=\"brief\">brief</option><option value=\"index\">index</option>" +
      "<option value=\"finding\">finding</option><option value=\"section\">section</option>" +
      "</select></div></div>" +
      "<p id=\"s-count\" class=\"sub\" role=\"status\" aria-live=\"polite\"></p>" +
      "<ol id=\"s-results\" class=\"results\"></ol>" +
      "</div></section>";
    const q = $("s-q"), k = $("s-k"), out = $("s-results"), count = $("s-count");
    function draw() {
      const needle = (q.value || "").trim().toLowerCase();
      const kind = k.value;
      if (!needle) {
        count.textContent = "Type a word to search " + S.search.length + " records.";
        out.innerHTML = "";
        return;
      }
      const terms = needle.split(/\s+/).filter(Boolean);
      const hit = S.search.filter((r) => {
        if (kind && r.kind !== kind) return false;
        const hay = (r.title + " " + r.text).toLowerCase();
        return terms.every((t) => hay.includes(t));
      }).sort((a, b) => score(b, terms) - score(a, terms)).slice(0, 80);
      count.textContent = hit.length + " match" + (hit.length === 1 ? "" : "es");
      out.innerHTML = hit.map((r) =>
        "<li><a href=\"" + esc(r.href) + "\"><b>" + esc(r.kind) + "</b>" + esc(r.title) +
        "<span class=\"l-sub\">" + esc(r.snippet) + "</span></a></li>"
      ).join("");
    }
    q.addEventListener("input", draw);
    k.addEventListener("change", draw);
    q.focus();
  }

  function score(r, terms) {
    const title = String(r.title || "").toLowerCase();
    const text = String(r.text || "").toLowerCase();
    let n = 0;
    for (const t of terms) {
      if (title === t) n += 40;
      else if (title.includes(t)) n += 20;
      if (text.includes(t)) n += 1;
    }
    if (r.kind === "source" || r.kind === "concept" || r.kind === "entity") n += 4;
    if (r.kind === "finding") n += 2;
    return n;
  }

  function renderMissing(msg) {
    main.innerHTML =
      "<section class=\"band\"><div class=\"wrap\">" +
      "<h1 tabindex=\"-1\">Page not found</h1>" +
      "<p>" + esc(msg) + "</p>" +
      "<p><a href=\"#/\">Return to the overview</a></p>" +
      "</div></section>";
  }

  function render() {
    if (!S || !Array.isArray(S.pages) || !Array.isArray(S.findings)) {
      main.innerHTML = "<section class=\"band\"><div class=\"wrap\"><h1>The research could not be loaded</h1><p>The data file is missing or damaged. Reload the page.</p></div></section>";
      return;
    }
    const route = parseRoute();
    setNav(route.view);
    if (route.view === "overview") renderOverview();
    else if (route.view === "religious") renderSection("religious");
    else if (route.view === "philosophical") renderSection("philosophical");
    else if (route.view === "scientific") renderSection("scientific");
    else if (route.view === "wiki") {
      if (route.slug) renderWikiPage(route.slug);
      else renderWikiHome();
    }
    else if (route.view === "sources") renderKind("source", "Sources", "Nineteen source pages from the wiki catalog.");
    else if (route.view === "concepts") renderKind("concept", "Concepts", "Seven concept pages that hold the gated claims together.");
    else if (route.view === "entities") renderKind("entity", "Entities", "Fourteen entity pages for authors and publishers named in the wiki.");
    else if (route.view === "syntheses") renderKind("synthesis", "Syntheses", "Three synthesis pages: the brief, the legacy inventory, and the next hypotheses.");
    else if (route.view === "index") renderDoc("index", "<a href=\"#/wiki\">Wiki</a> · index");
    else if (route.view === "brief") renderDoc("research-brief", "Brief · research-brief.md");
    else if (route.view === "findings-log") renderDoc("findings-log", "Brief · findings-log.md");
    else if (route.view === "log") renderDoc("log", "<a href=\"#/wiki\">Wiki</a> · log");
    else if (route.view === "findings") renderFindings();
    else if (route.view === "finding") renderFinding(route.id);
    else if (route.view === "search") renderSearch();
    else if (route.view === "about") renderDoc("readme", "About this repository");
    else renderMissing("That route is not part of this site.");
    const h = main.querySelector("h1");
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    document.title = (h ? h.textContent + " · " : "") + "The Meaning of Life";
  }

  document.querySelector(".skip").addEventListener("click", (e) => {
    e.preventDefault();
    main.focus();
  });

  window.addEventListener("hashchange", render);
  if (!location.hash) location.replace("#/");
  else render();
})();
