#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "_site");
const SITE_SRC = path.join(ROOT, "site");

const EXPECTED = { sources: 19, entities: 14, concepts: 7, syntheses: 3 };

const SOURCE_SLUGS = [
  "baumeister-happy-vs-meaningful",
  "camus-myth-of-sisyphus",
  "cohen-purpose-mortality-2016",
  "czekierda-meaning-health-2017",
  "ecclesiastes-kjv",
  "frankl-doctor-and-the-soul",
  "frankl-mans-search-for-meaning",
  "gallup-purpose-wellbeing-2014",
  "gallup-religion-and-purpose",
  "heintzelman-king-life-is-pretty-meaningful-2014",
  "king-hicks-science-of-meaning-2021",
  "nagel-the-absurd",
  "oishi-diener-meaning-2014",
  "pew-meaning-2018",
  "pew-meaning-2021",
  "philpapers-survey-2020",
  "steger-meaning-in-life-questionnaire",
  "tolstoy-a-confession",
  "wolf-meaning-in-life"
];

const ENTITY_SLUGS = [
  "albert-camus",
  "david-bourget",
  "david-chalmers",
  "gallup",
  "joshua-hicks",
  "laura-king",
  "leo-tolstoy",
  "michael-steger",
  "pew-research-center",
  "roy-baumeister",
  "samantha-heintzelman",
  "susan-wolf",
  "thomas-nagel",
  "viktor-frankl"
];

const CONCEPT_SLUGS = [
  "meaning-and-mortality",
  "meaning-facets",
  "meaning-versus-happiness",
  "sources-of-meaning",
  "the-absurd",
  "three-avenues",
  "will-to-meaning"
];

const SYNTHESIS_SLUGS = [
  "legacy-findings-inventory",
  "meaning-of-life-brief",
  "next-hypotheses"
];

const ALLOWLIST = [
  { rel: "README.md", slug: "readme", kind: "readme" },
  { rel: "research/research-brief.md", slug: "research-brief", kind: "brief" },
  { rel: "research/findings-log.md", slug: "findings-log", kind: "brief" },
  { rel: "research/wiki/index.md", slug: "index", kind: "index" },
  { rel: "research/wiki/log.md", slug: "log", kind: "log" },
  ...SOURCE_SLUGS.map((slug) => ({
    rel: "research/wiki/sources/" + slug + ".md",
    slug,
    kind: "source"
  })),
  ...ENTITY_SLUGS.map((slug) => ({
    rel: "research/wiki/entities/" + slug + ".md",
    slug,
    kind: "entity"
  })),
  ...CONCEPT_SLUGS.map((slug) => ({
    rel: "research/wiki/concepts/" + slug + ".md",
    slug,
    kind: "concept"
  })),
  ...SYNTHESIS_SLUGS.map((slug) => ({
    rel: "research/wiki/syntheses/" + slug + ".md",
    slug,
    kind: "synthesis"
  }))
];

const FINDINGS_REL = "research/findings.tsv";

function fail(msg) {
  console.error("build failed: " + msg);
  process.exit(1);
}

function readUtf8(rel) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) fail("missing allowlisted file " + rel);
  return fs.readFileSync(abs, "utf8");
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slugify(text) {
  return String(text)
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "section";
}

function safeUrl(url) {
  const u = String(url || "").trim();
  if (/^https?:\/\//i.test(u) || /^mailto:/i.test(u)) return u;
  return "";
}

function inline(text, known) {
  let s = escapeHtml(text);
  s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
  s = s.replace(/\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]/g, (_, slug, label) => {
    const id = slug.trim();
    const name = (label || id).trim();
    if (!known.has(id)) return "<span class=\"missing\">[[" + escapeHtml(id) + "]]</span>";
    return "<a class=\"wiki\" href=\"#/wiki/" + encodeURIComponent(id) + "\">" + escapeHtml(name) + "</a>";
  });
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    const url = safeUrl(href.replace(/&amp;/g, "&"));
    if (!url) return label;
    return "<a href=\"" + escapeHtml(url) + "\" rel=\"noopener noreferrer\">" + label + "</a>";
  });
  s = s.replace(/(^|[\s(])((?:https?:\/\/)[^\s<]+)/g, (_, pre, url) => {
    const clean = url.replace(/[),.;]+$/, "");
    const tail = url.slice(clean.length);
    const safe = safeUrl(clean.replace(/&amp;/g, "&").replace(/&quot;/g, "\""));
    if (!safe) return pre + url;
    return pre + "<a href=\"" + escapeHtml(safe) + "\" rel=\"noopener noreferrer\">" + clean + "</a>" + tail;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>");
  return s;
}

function isTableSep(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function splitRow(line) {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|")) s = s.slice(0, -1);
  return s.split("|").map((c) => c.trim());
}

function renderMarkdown(md, known) {
  const lines = String(md).replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;
  let para = [];

  function flushPara() {
    if (!para.length) return;
    out.push("<p>" + inline(para.join(" "), known) + "</p>");
    para = [];
  }

  while (i < lines.length) {
    const line = lines[i];

    if (/^```/.test(line)) {
      flushPara();
      const buf = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i])) {
        buf.push(lines[i]);
        i += 1;
      }
      out.push("<pre><code>" + escapeHtml(buf.join("\n")) + "</code></pre>");
      i += 1;
      continue;
    }

    if (/^\s*$/.test(line)) {
      flushPara();
      i += 1;
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      flushPara();
      const level = heading[1].length;
      const text = heading[2].trim();
      const id = slugify(text);
      const finding = /^(f\d+)\b/.exec(text);
      const label = inline(text, known);
      const inner = finding ? "<a href=\"#/finding/" + finding[1] + "\">" + label + "</a>" : label;
      out.push("<h" + level + " id=\"" + id + "\">" + inner + "</h" + level + ">");
      i += 1;
      continue;
    }

    if (/^---+$/.test(line.trim()) || /^\*\*\*+$/.test(line.trim())) {
      flushPara();
      out.push("<hr>");
      i += 1;
      continue;
    }

    if (/^\s*>/.test(line)) {
      flushPara();
      const buf = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*>\s?/, ""));
        i += 1;
      }
      out.push("<blockquote><p>" + inline(buf.join(" "), known) + "</p></blockquote>");
      continue;
    }

    if (line.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      flushPara();
      const header = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes("|") && !/^\s*$/.test(lines[i])) {
        rows.push(splitRow(lines[i]));
        i += 1;
      }
      let html = "<table><thead><tr>" + header.map((c) => "<th>" + inline(c, known) + "</th>").join("") + "</tr></thead><tbody>";
      for (const row of rows) {
        html += "<tr>" + header.map((_, idx) => "<td>" + inline(row[idx] || "", known) + "</td>").join("") + "</tr>";
      }
      html += "</tbody></table>";
      out.push(html);
      continue;
    }

    const ul = /^\s*[-*]\s+(.*)$/.exec(line);
    const ol = /^\s*\d+\.\s+(.*)$/.exec(line);
    if (ul || ol) {
      flushPara();
      const ordered = Boolean(ol);
      const tag = ordered ? "ol" : "ul";
      const items = [];
      while (i < lines.length) {
        const m = ordered ? /^\s*\d+\.\s+(.*)$/.exec(lines[i]) : /^\s*[-*]\s+(.*)$/.exec(lines[i]);
        if (!m) break;
        items.push("<li>" + inline(m[1], known) + "</li>");
        i += 1;
      }
      out.push("<" + tag + ">" + items.join("") + "</" + tag + ">");
      continue;
    }

    para.push(line.trim());
    i += 1;
  }
  flushPara();
  return out.join("\n");
}

function firstHeading(md) {
  const m = /^#\s+(.+)$/m.exec(md);
  return m ? m[1].trim() : "";
}

function extractSection(md, heading) {
  const re = new RegExp("^##\\s+" + heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*$", "m");
  const m = re.exec(md);
  if (!m) return "";
  const start = m.index + m[0].length;
  const rest = md.slice(start);
  const next = /^##\s+/m.exec(rest);
  return (next ? rest.slice(0, next.index) : rest).trim();
}

function plainText(md) {
  return String(md)
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]/g, (_, slug, label) => label || slug)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#>*_`]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function snippet(text, n) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  return t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…";
}

function parseTsv(raw) {
  const lines = raw.replace(/\r\n/g, "\n").split("\n").filter((l) => l.length);
  if (!lines.length) fail("findings.tsv is empty");
  const header = lines[0].split("\t");
  const expected = ["id", "cycle", "question_n", "status", "claim", "source_url", "locator", "source_tier", "note"];
  if (header.join("\t") !== expected.join("\t")) fail("findings.tsv header does not match the ledger columns");
  return lines.slice(1).map((line, idx) => {
    const cols = line.split("\t");
    if (cols.length !== expected.length) fail("findings.tsv row " + (idx + 2) + " has " + cols.length + " columns");
    const row = {};
    expected.forEach((k, i) => { row[k] = cols[i]; });
    return row;
  });
}

function parseInventory(md) {
  const map = {};
  const re = /^\|\s*(f\d+)\s*\|\s*`?([^|`]+)`?\s*\|\s*([^|]+)\s*\|\s*\[\[([^\]]+)\]\]/gm;
  let m;
  while ((m = re.exec(md))) {
    map[m[1]] = { ledger: m[2].trim(), gate: m[3].trim(), page: m[4].trim() };
  }
  return map;
}

function extractQuestions(brief) {
  const block = extractSection(brief, "Prioritized questions") || brief;
  const items = [];
  const re = /^\d+\.\s+([\s\S]*?)(?=^\d+\.\s+|\n##\s+|$)/gm;
  let m;
  while ((m = re.exec(block))) items.push(m[1].trim().replace(/\s+/g, " "));
  return items;
}

function thesisOf(md) {
  const core = extractSection(md, "Core thesis");
  if (core) return snippet(plainText(core), 280);
  const text = plainText(md.replace(/^#.*$/m, ""));
  return snippet(text, 280);
}

function rmrf(dir) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) rmrf(p);
    else fs.unlinkSync(p);
  }
  fs.rmdirSync(dir);
}

function copyFile(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

function sectionCards(slugs, pagesBySlug) {
  return slugs.map((slug) => {
    const p = pagesBySlug.get(slug);
    if (!p) fail("section references missing page " + slug);
    return { slug, title: p.title, thesis: p.summary };
  });
}

function sectionHtml(slugs, pagesBySlug, known) {
  return slugs.map((slug) => {
    const p = pagesBySlug.get(slug);
    const thesis = extractSection(p.raw, "Core thesis");
    const facts = extractSection(p.raw, "Verified Facts & Numbers");
    let md = "# " + p.title + "\n\n";
    if (thesis) md += thesis + "\n\n";
    else md += p.raw.replace(/^#.*\n/, "") + "\n\n";
    if (facts) {
      const keepBits = facts.split(/^### /m).filter((chunk) => /KEEP/.test(chunk.split("\n")[0] || "") || /^f\d+ — KEEP/.test(chunk) || /KEEP/.test(chunk.slice(0, 80)));
      const excerpt = keepBits.slice(0, 3).map((c) => "### " + c.trim()).join("\n\n");
      if (excerpt) md += excerpt + "\n\n";
    }
    md += "Read the full page: [[" + slug + "]].\n";
    return "<article class=\"card\" style=\"margin-bottom:1.2em\">" + renderMarkdown(md, known) + "</article>";
  }).join("\n");
}

function build() {
  for (const item of ALLOWLIST) {
    if (!fs.existsSync(path.join(ROOT, item.rel))) fail("allowlist file missing: " + item.rel);
  }
  if (!fs.existsSync(path.join(ROOT, FINDINGS_REL))) fail("missing " + FINDINGS_REL);
  if (!fs.existsSync(path.join(SITE_SRC, "style.css"))) fail("missing site/style.css");
  if (!fs.existsSync(path.join(SITE_SRC, "app.js"))) fail("missing site/app.js");

  const known = new Set(ALLOWLIST.map((a) => a.slug));
  const pages = ALLOWLIST.map((item) => {
    const raw = readUtf8(item.rel);
    const title = firstHeading(raw) || item.slug;
    const html = renderMarkdown(raw, known);
    const text = plainText(raw);
    return {
      slug: item.slug,
      kind: item.kind,
      rel: item.rel,
      title,
      summary: thesisOf(raw),
      html,
      text,
      raw
    };
  });

  const counts = {
    sources: pages.filter((p) => p.kind === "source").length,
    entities: pages.filter((p) => p.kind === "entity").length,
    concepts: pages.filter((p) => p.kind === "concept").length,
    syntheses: pages.filter((p) => p.kind === "synthesis").length
  };
  for (const k of Object.keys(EXPECTED)) {
    if (counts[k] !== EXPECTED[k]) fail("expected " + EXPECTED[k] + " " + k + ", found " + counts[k]);
  }

  const findings = parseTsv(readUtf8(FINDINGS_REL));
  if (findings.length !== 53) fail("expected 53 findings rows, found " + findings.length);

  const inventoryMd = pages.find((p) => p.slug === "legacy-findings-inventory").raw;
  const inventory = parseInventory(inventoryMd);
  const brief = pages.find((p) => p.slug === "research-brief");
  const questions = extractQuestions(brief.raw);
  if (questions.length !== 8) fail("expected 8 brief questions, found " + questions.length);

  const pagesBySlug = new Map(pages.map((p) => [p.slug, p]));
  const indexPage = pages.find((p) => p.slug === "index");
  const briefSynth = pages.find((p) => p.slug === "meaning-of-life-brief");

  const religiousSlugs = ["ecclesiastes-kjv", "tolstoy-a-confession", "gallup-religion-and-purpose", "leo-tolstoy"];
  const philosophicalSlugs = [
    "camus-myth-of-sisyphus",
    "nagel-the-absurd",
    "wolf-meaning-in-life",
    "philpapers-survey-2020",
    "the-absurd",
    "albert-camus",
    "thomas-nagel",
    "susan-wolf"
  ];
  const scientificSlugs = [
    "frankl-mans-search-for-meaning",
    "frankl-doctor-and-the-soul",
    "steger-meaning-in-life-questionnaire",
    "king-hicks-science-of-meaning-2021",
    "baumeister-happy-vs-meaningful",
    "cohen-purpose-mortality-2016",
    "czekierda-meaning-health-2017",
    "pew-meaning-2018",
    "pew-meaning-2021",
    "gallup-purpose-wellbeing-2014",
    "oishi-diener-meaning-2014",
    "heintzelman-king-life-is-pretty-meaningful-2014",
    "will-to-meaning",
    "three-avenues",
    "meaning-facets",
    "meaning-versus-happiness",
    "meaning-and-mortality",
    "sources-of-meaning"
  ];

  const overview = {
    title: "The Meaning of Life",
    lede: "The job of this folder is to fix what the primary texts, the original measurement papers, the meta-analyses that actually pooled the data, and the official surveys literally say. It is not to decide which answer is true.",
    stats: [
      { n: String(counts.sources), label: "wiki sources" },
      { n: String(counts.entities), label: "entities" },
      { n: String(counts.concepts), label: "concepts" },
      { n: String(counts.syntheses), label: "syntheses" },
      { n: String(findings.length), label: "ledger rows" },
      { n: String(findings.filter((f) => f.status === "kept").length), label: "ledger kept" }
    ],
    questions: questions.map((q) => ({ html: inline(q, known) })),
    sections: [
      {
        route: "religious",
        title: "Religious answers",
        blurb: "Ecclesiastes in the King James Version, Tolstoy’s Confession, and Gallup’s 2007 item on religion and purpose."
      },
      {
        route: "philosophical",
        title: "Philosophical answers",
        blurb: "Camus, Nagel, Wolf, and the 2020 PhilPapers Survey, kept as separate primary texts."
      },
      {
        route: "scientific",
        title: "Scientific and secular answers",
        blurb: "Frankl, the Meaning in Life Questionnaire, happiness and meaning, health and mortality estimates, and the Pew and Gallup surveys."
      }
    ],
    limit: "The repository README also names Practice and Personal reflection. The research files contain no diagnostic, ritual, or first-person working note, so those pages are not built. The reading does not pick a winning answer."
  };

  const sections = {
    religious: {
      kicker: "Religious answers",
      title: "Religious answers",
      lede: "The research files that speak in a religious register are Ecclesiastes, Tolstoy’s Confession, and Gallup’s report on religion and purpose. Pew’s 2018 closed-ended survey also records religion as a named source of meaning.",
      note: "Cards quote each page’s own core thesis. Open the wiki page for locators, KEEP rows, and DROP rows.",
      cards: sectionCards(religiousSlugs, pagesBySlug),
      html: sectionHtml(["ecclesiastes-kjv", "tolstoy-a-confession", "gallup-religion-and-purpose"], pagesBySlug, known) +
        "<article class=\"card\">" + renderMarkdown(
          "## Pew, religion as a source\n\n" +
          extractSection(pagesBySlug.get("pew-meaning-2018").raw, "Verified Facts & Numbers") +
          "\n\nRead the full page: [[pew-meaning-2018]].\n",
          known
        ) + "</article>"
    },
    philosophical: {
      kicker: "Philosophical answers",
      title: "Philosophical answers",
      lede: "Camus, Nagel, and Wolf are kept as separate primary texts. The 2020 PhilPapers Survey records how philosophers answered “Meaning of life: subjective, objective, or nonexistent?”",
      note: "Nagel’s essay states Camus’s world-collision reading and then denies it. The wiki keeps both texts.",
      cards: sectionCards(philosophicalSlugs, pagesBySlug),
      html: sectionHtml(["camus-myth-of-sisyphus", "nagel-the-absurd", "wolf-meaning-in-life", "the-absurd", "philpapers-survey-2020"], pagesBySlug, known)
    },
    scientific: {
      kicker: "Scientific and secular answers",
      title: "Scientific and secular answers",
      lede: "Measurement papers, meta-analyses, and official surveys. Frankl’s will to meaning sits here because the brief treats it as a primary text with edition-specific sentences, not as a practice manual.",
      note: "Health correlation and mortality relative risk are different estimates. Question form changes survey answers.",
      cards: sectionCards(scientificSlugs, pagesBySlug),
      html: sectionHtml([
        "frankl-mans-search-for-meaning",
        "will-to-meaning",
        "three-avenues",
        "steger-meaning-in-life-questionnaire",
        "meaning-facets",
        "baumeister-happy-vs-meaningful",
        "meaning-versus-happiness",
        "cohen-purpose-mortality-2016",
        "czekierda-meaning-health-2017",
        "meaning-and-mortality",
        "sources-of-meaning"
      ], pagesBySlug, known)
    }
  };

  const search = [];
  for (const p of pages) {
    search.push({
      kind: p.kind,
      title: p.title,
      href: p.slug === "index" ? "#/index" : p.slug === "research-brief" ? "#/brief" : p.slug === "findings-log" ? "#/findings-log" : p.slug === "readme" ? "#/about" : p.slug === "log" ? "#/log" : "#/wiki/" + p.slug,
      text: p.text,
      snippet: snippet(p.summary || p.text, 160)
    });
  }
  for (const f of findings) {
    search.push({
      kind: "finding",
      title: f.id + " · " + f.status,
      href: "#/finding/" + f.id,
      text: [f.id, f.status, f.claim, f.locator, f.note, f.source_tier].join(" "),
      snippet: snippet(f.claim, 160)
    });
  }
  search.push({
    kind: "section",
    title: "Religious answers",
    href: "#/religious",
    text: sections.religious.lede + " " + religiousSlugs.join(" "),
    snippet: sections.religious.lede
  });
  search.push({
    kind: "section",
    title: "Philosophical answers",
    href: "#/philosophical",
    text: sections.philosophical.lede + " " + philosophicalSlugs.join(" "),
    snippet: sections.philosophical.lede
  });
  search.push({
    kind: "section",
    title: "Scientific and secular answers",
    href: "#/scientific",
    text: sections.scientific.lede + " " + scientificSlugs.join(" "),
    snippet: sections.scientific.lede
  });

  const built = new Date().toISOString().slice(0, 10);
  const publicPages = pages.map(({ raw, ...rest }) => rest);

  const data = {
    meta: {
      title: "The Meaning of Life",
      built,
      counts,
      findings: findings.length
    },
    pages: publicPages,
    findings,
    inventory,
    overview,
    sections,
    search,
    indexSummary: snippet(plainText(indexPage.raw), 240),
    briefSummary: snippet(plainText(briefSynth.raw), 240)
  };

  rmrf(OUT);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, ".nojekyll"), "");
  copyFile(path.join(SITE_SRC, "style.css"), path.join(OUT, "style.css"));
  copyFile(path.join(SITE_SRC, "app.js"), path.join(OUT, "app.js"));
  fs.writeFileSync(path.join(OUT, "data.js"), "window.SITE = " + JSON.stringify(data) + ";\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The Meaning of Life</title>
<meta name="description" content="A static reading of the Meaning of Life research wiki: primary texts, surveys, and the findings ledger.">
<meta name="theme-color" content="#5b1832">
<meta name="referrer" content="no-referrer">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%235b1832'/%3E%3Ctext x='16' y='23' font-family='Georgia,serif' font-size='18' text-anchor='middle' fill='%23d8b45c'%3EM%3C/text%3E%3C/svg%3E">
<link rel="stylesheet" href="./style.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="mark" href="#/">The Meaning of Life</a>
  <div class="top-tools">
    <button type="button" class="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="nav">Menu</button>
    <button type="button" class="theme-btn" id="theme-btn" aria-pressed="false">Dark</button>
  </div>
  <nav id="nav" aria-label="Main">
    <a href="#/" data-v="overview">Overview</a>
    <a href="#/religious" data-v="religious">Religious</a>
    <a href="#/philosophical" data-v="philosophical">Philosophical</a>
    <a href="#/scientific" data-v="scientific">Scientific</a>
    <a href="#/wiki" data-v="wiki">Wiki</a>
    <a href="#/findings" data-v="findings">Findings</a>
    <a href="#/search" data-v="search">Search</a>
    <a href="#/brief" data-v="brief">Brief</a>
  </nav>
</header>
<main id="main" tabindex="-1">
  <p class="band boot">Loading the research wiki…</p>
  <noscript><p class="band boot">This site needs JavaScript to open wiki pages, search, and the findings ledger. The compiled data file is <a href="./data.js">data.js</a>.</p></noscript>
</main>
<footer class="band foot">
  <div class="wrap">
    <p>Compiled from the research wiki and <code>findings.tsv</code>. Local raw sources are missing; remote links on the source pages are not local files. The reading does not pick a winning answer. Built ${escapeHtml(built)}.</p>
  </div>
</footer>
<script src="./data.js"></script>
<script src="./app.js"></script>
</body>
</html>
`;
  fs.writeFileSync(path.join(OUT, "index.html"), html);

  const indexHtml = fs.readFileSync(path.join(OUT, "index.html"), "utf8");
  if (!indexHtml.includes('href="./style.css"') || !indexHtml.includes('src="./data.js"') || !indexHtml.includes('src="./app.js"')) {
    fail("index.html is missing relative ./ asset paths");
  }
  if (indexHtml.includes('href="/') || indexHtml.includes('src="/')) fail("index.html contains root-absolute asset paths");
  if (!fs.existsSync(path.join(OUT, ".nojekyll"))) fail(".nojekyll was not written");

  const missingWiki = [];
  for (const p of pages) {
    const links = p.raw.match(/\[\[([^\]|#]+)(?:\|[^\]]+)?\]\]/g) || [];
    for (const rawLink of links) {
      const slug = rawLink.replace(/^\[\[/, "").replace(/\]\]$/, "").split("|")[0].trim();
      if (!known.has(slug)) missingWiki.push(p.slug + " -> " + slug);
    }
  }
  if (missingWiki.length) fail("unresolved wiki links: " + missingWiki.join(", "));

  console.log("built _site/");
  console.log("sources " + counts.sources + ", entities " + counts.entities + ", concepts " + counts.concepts + ", syntheses " + counts.syntheses);
  console.log("pages " + pages.length + ", findings " + findings.length + ", search " + search.length);
}

build();
