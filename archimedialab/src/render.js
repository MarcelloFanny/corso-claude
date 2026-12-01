// Trasforma pagine e blocchi in HTML. Tutto il testo inserito nel pannello viene "escapato":
// nessun HTML arbitrario arriva sul sito pubblicato.
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { ASSETS_DIR, DOCS_DIR } from "./paths.js";
import { getMedia } from "./db.js";
import { CONTACT_ACTION, FORM_ACTION } from "./target.js";
import { formDefinition } from "./forms.js";

// ---------- utilità di testo ----------
export const esc = (s = "") => String(s ?? "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export function safeUrl(u = "") {
  u = String(u || "").trim();
  if (!u) return "";
  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(u)) return u;
  if (/^[a-z0-9-]+(\/[a-z0-9-]*)*\/?(#[\w-]*)?$/i.test(u)) return "/" + u; // "chi-siamo" -> "/chi-siamo"
  return "";
}

// *parola* = evidenziata in rosso; **parola** = grassetto; [testo](link)
function inline(s, { highlight = true } = {}) {
  let out = esc(s);
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
    const href = safeUrl(u.replace(/&amp;/g, "&"));
    return href ? `<a href="${esc(href)}">${t}</a>` : t;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  if (highlight) out = out.replace(/\*([^*]+)\*/g, '<span class="hl">$1</span>');
  return out;
}
const plain = (s = "") => String(s).replace(/\*+([^*]+)\*+/g, "$1").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

// Testo ricco minimale: paragrafi separati da una riga vuota, "- " per gli elenchi, "## " per i sottotitoli.
export function rich(md = "") {
  return String(md).replace(/\r/g, "").split(/\n{2,}/).map((chunk) => {
    const lines = chunk.split("\n").filter((l) => l.trim() !== "");
    if (!lines.length) return "";
    if (lines.every((l) => /^\s*[-•]\s+/.test(l)))
      return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-•]\s+/, ""), { highlight: false })}</li>`).join("")}</ul>`;
    if (lines.length === 1 && /^##\s+/.test(lines[0])) return `<h3>${inline(lines[0].replace(/^##\s+/, ""), { highlight: false })}</h3>`;
    return `<p>${lines.map((l) => inline(l, { highlight: false })).join("<br>")}</p>`;
  }).join("\n");
}

const lines = (v) => (Array.isArray(v) ? v : String(v || "").split("\n")).map((s) => String(s).trim()).filter(Boolean);
const slugId = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");

// Titolo diviso in righe animate. Il primo titolo della pagina diventa H1.
function heading(ctx, text, { id, cls = "" } = {}) {
  const tag = ctx.h1Used ? "h2" : "h1";
  ctx.h1Used = true;
  const rows = lines(text);
  if (!rows.length) return "";
  return `<${tag} class="split ${cls}"${id ? ` id="${id}"` : ""}>${rows.map((r) => `<span class="line"><span>${inline(r)}</span></span>`).join("")}</${tag}>`;
}
const kickerHtml = (k, attrs = " data-reveal") => (k ? `<p class="kicker"${attrs}>${esc(k)}</p>` : "");

// ---------- immagini ----------
export function mediaUrl(m, w) { return `/media/${m.folder}/${w}.webp`; }
function picture(id, { sizes = "100vw", eager = false, cls = "", alt } = {}) {
  const m = id ? getMedia(Number(id)) : null;
  if (!m) return "";
  const srcset = m.sizes.map((w) => `${mediaUrl(m, w)} ${w}w`).join(", ");
  const fallback = m.sizes[Math.min(1, m.sizes.length - 1)];
  return `<img${cls ? ` class="${cls}"` : ""} src="${mediaUrl(m, fallback)}" srcset="${srcset}" sizes="${sizes}" width="${m.width}" height="${m.height}" alt="${esc(alt ?? m.alt ?? "")}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

function button(label, link, cls = "btn btn-primary") {
  const href = safeUrl(link);
  return label && href ? `<a href="${esc(href)}" class="${cls}"><span>${esc(label)}</span></a>` : "";
}

// ---------- blocchi ----------
const R = {
  hero(d, ctx) {
    const words = lines(d.rotatorWords);
    const visual = d.image
      ? `<div class="hero-image">${picture(d.image, { sizes: "(max-width: 860px) 100vw, 560px", eager: true })}</div>`
      : `<div class="builder" aria-hidden="true"><div class="builder-frame"><div class="builder-bar"><i></i><i></i><i></i><span>${esc(ctx.host)}</span></div>
<div class="builder-canvas"><div class="cols"><i></i><i></i><i></i><i></i><i></i><i></i></div>
${["nav:0.2", "hero:0.6", "title:1", "text1:0.8", "text2:0.8", "cta:1.2", "side:0.4", "card1:0.9", "card2:0.9", "card3:0.9"].map((x) => { const [n, dpt] = x.split(":"); return `<div class="blk b-${n}" data-depth="${dpt}"></div>`; }).join("")}
</div></div><div class="builder-meta"><span class="meta-label">Layout</span><span class="meta-value" id="layout-name">01 / Vetrina</span><span class="meta-line"><i></i></span></div></div>`;
    return `<section class="hero"><div class="wrap hero-grid"><div class="hero-text">
${d.tag ? `<p class="tag" data-reveal><span class="dot"></span> ${esc(d.tag)}</p>` : ""}
${heading(ctx, d.title)}
${words.length ? `<p class="rotator"><span class="rotator-fixed">${esc(d.rotatorPrefix || "")}</span><span class="rotator-window" aria-hidden="true"><span class="rotator-list">${words.map((w) => `<span>${esc(w)}</span>`).join("")}</span></span><span class="sr-only">${esc(words.join(", "))}</span></p>` : ""}
${d.lead ? `<p class="lead" data-reveal>${inline(d.lead, { highlight: false })}</p>` : ""}
<div class="hero-actions" data-reveal>${button(d.primaryLabel, d.primaryLink)}${d.secondaryLabel && safeUrl(d.secondaryLink) ? `<a href="${esc(safeUrl(d.secondaryLink))}" class="link-arrow">${esc(d.secondaryLabel)} <i aria-hidden="true"></i></a>` : ""}</div>
</div>${visual}</div></section>`;
  },

  intro(d, ctx) {
    return `<section class="intro"><div class="wrap"><header class="section-head">${kickerHtml(d.kicker, "")}${heading(ctx, d.title)}${d.lead ? `<p class="section-intro lead">${inline(d.lead, { highlight: false })}</p>` : ""}</header></div></section>`;
  },

  marquee(d) {
    const items = lines(d.items);
    if (!items.length) return "";
    const row = items.map((i) => `<span>${esc(i)}</span>`).join("");
    return `<div class="marquee" aria-hidden="true"><div class="marquee-track">${row}${row}</div></div>`;
  },

  services(d, ctx, b) {
    const id = `t-${b.id}`;
    const extra = lines(d.extraItems);
    return `<section class="services"${anchorAttr(d)} aria-labelledby="${id}"><div class="wrap">
<header class="section-head">${kickerHtml(d.kicker)}${heading(ctx, d.title, { id })}${d.intro ? `<p class="section-intro" data-reveal>${inline(d.intro, { highlight: false })}</p>` : ""}</header>
<ol class="service-list">${(d.items || []).map((it, i) => {
      const href = safeUrl(it.link);
      const name = href ? `<a href="${esc(href)}">${esc(it.title)}</a>` : esc(it.title);
      return `<li class="service" data-reveal><span class="s-num">${String(i + 1).padStart(2, "0")}</span><h3>${name}</h3><p>${inline(it.text || "", { highlight: false })}</p>${href ? '<span class="s-arrow" aria-hidden="true"></span>' : ""}</li>`;
    }).join("")}</ol>
${extra.length ? `<aside class="also" data-reveal><p class="also-title">${esc(d.extraTitle || "")}</p><ul class="also-list">${extra.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>${safeUrl(d.extraLink) ? `<a class="link-arrow also-link" href="${esc(safeUrl(d.extraLink))}">Scopri di più <i aria-hidden="true"></i></a>` : ""}</aside>` : ""}
</div></section>`;
  },

  steps(d, ctx, b) {
    const id = `t-${b.id}`;
    const items = d.items || [];
    return `<section class="method"${anchorAttr(d)} aria-labelledby="${id}"><div class="wrap method-grid">
<header class="method-head">${kickerHtml(d.kicker, "")}${heading(ctx, d.title, { id, cls: "no-split" })}${d.lead ? `<p class="method-lead">${esc(d.lead)}</p>` : ""}
<div class="method-meter" aria-hidden="true"><span class="meter-fill"></span><span class="meter-count"><b class="step-now">1</b> / ${items.length}</span></div></header>
<ol class="steps">${items.map((s, i) => `<li class="step${i === items.length - 1 && items.length > 1 ? " step-last" : ""}"><p class="step-label">${esc(s.label)}</p><h3>${esc(s.title)}</h3><p>${inline(s.text || "", { highlight: false })}</p>${s.need ? `<p class="step-need"><span>Ti serve</span> ${esc(s.need)}</p>` : ""}</li>`).join("")}</ol>
</div></section>`;
  },

  works(d, ctx, b) {
    const id = `t-${b.id}`;
    const items = d.items || [];
    const cats = [...new Set(items.map((i) => (i.category || "").trim()).filter(Boolean))];
    const itemTag = d.title ? "h3" : "h2"; // senza titolo di sezione, i progetti sono il livello successivo all'H1
    return `<section class="work"${anchorAttr(d)} aria-labelledby="${id}"><div class="wrap">
<header class="section-head work-head"><div>${kickerHtml(d.kicker)}${heading(ctx, d.title, { id })}${d.intro ? `<p class="section-intro" data-reveal>${inline(d.intro, { highlight: false })}</p>` : ""}</div>
${cats.length > 1 ? `<div class="filters" role="group" aria-label="Filtra i lavori" data-reveal><button class="filter is-on" data-filter="all">Tutti</button>${cats.map((c) => `<button class="filter" data-filter="${esc(slugId(c))}">${esc(c)}</button>`).join("")}</div>` : ""}</header>
<div class="work-grid">${items.map((it, i) => {
      const visual = it.image
        ? `<div class="case-visual has-image">${picture(it.image, { sizes: "(max-width: 860px) 100vw, 640px", alt: it.name })}</div>`
        : `<div class="case-visual v${(i % 4) + 1}"><div class="parallax"><i></i><i></i><i></i></div><span>Anteprima</span></div>`;
      const href = safeUrl(it.link);
      return `<article class="case" data-tags="${esc(slugId(it.category))}">${href ? `<a href="${esc(href)}" class="case-link" rel="noopener">` : ""}${visual}<div class="case-body"><${itemTag}>${esc(it.name)}</${itemTag}><p>${esc(it.subtitle || "")}</p><ul class="credits">${lines(it.credits).map((c) => `<li>${esc(c)}</li>`).join("")}</ul></div>${href ? "</a>" : ""}</article>`;
    }).join("")}</div></div></section>`;
  },

  studio(d, ctx, b) {
    const id = `t-${b.id}`;
    const num = String(d.number || "");
    const isNum = /^\d+$/.test(num);
    return `<section class="studio"${anchorAttr(d)} aria-labelledby="${id}"><div class="wrap studio-grid">
${num ? `<div class="big-number"><span class="count"${isNum ? ` data-count="${num}"` : ""} aria-hidden="true">${esc(num)}</span><span class="big-caption">${esc(d.numberCaption || "")}</span></div>` : "<div></div>"}
<div class="studio-text">${kickerHtml(d.kicker)}${heading(ctx, d.title, { id })}<div class="prose" data-reveal>${rich(d.body)}</div></div>
${(d.facts || []).length ? `<ul class="facts">${d.facts.map((f) => `<li data-reveal><strong>${esc(f.value)}</strong><span>${esc(f.label)}</span></li>`).join("")}</ul>` : ""}
</div></section>`;
  },

  faq(d, ctx, b) {
    const id = `t-${b.id}`;
    ctx.faq.push(...(d.items || []).filter((q) => q.question && q.answer));
    return `<section class="faq"${anchorAttr(d)} aria-labelledby="${id}"><div class="wrap faq-grid">
<header class="section-head">${kickerHtml(d.kicker)}${heading(ctx, d.title, { id })}</header>
<div class="faq-list">${(d.items || []).map((q) => `<details data-reveal><summary><h3>${esc(q.question)}</h3></summary><div class="answer"><p>${inline(q.answer || "", { highlight: false })}</p></div></details>`).join("")}</div>
</div></section>`;
  },

  contact(d, ctx, b) {
    const id = `t-${b.id}`;
    const s = ctx.settings;
    const opts = lines(d.options);
    const m = d.marquee ? `<span>${esc(d.marquee)}</span>`.repeat(4) : "";
    return `<section class="contact"${anchorAttr(d, "contatti")} aria-labelledby="${id}">
${m ? `<div class="contact-marquee" aria-hidden="true"><div class="marquee-track">${m}</div></div>` : '<div class="contact-spacer"></div>'}
<div class="wrap contact-grid"><div class="contact-text">${kickerHtml(d.kicker, "")}${heading(ctx, d.title, { id, cls: "no-split" })}
${d.text ? `<p>${inline(d.text, { highlight: false })}</p>` : ""}
<address><span>${esc(s.legalName || s.siteName || "")}</span>${s.street ? `<span>${esc(s.street)}, ${esc(s.postalCode || "")} ${esc(s.city || "")}${s.region ? ` (${esc(s.region)})` : ""}</span>` : ""}${s.phone ? `<a href="tel:${esc(s.phone.replace(/[^\d+]/g, ""))}">${esc(s.phone)}</a>` : ""}${s.email ? `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : ""}</address></div>
${d.showForm ? `<form class="contact-form" action="${CONTACT_ACTION}" method="post">
${opts.length ? `<fieldset class="chips"><legend>Di cosa hai bisogno?</legend>${opts.map((o, i) => `<label><input type="checkbox" id="s-${b.id}-${i}" name="servizi" value="${esc(o)}"> ${esc(o)}</label>`).join("")}</fieldset>` : ""}
<label class="field" for="f-nome-${b.id}"><span>Nome e azienda</span><input type="text" id="f-nome-${b.id}" name="nome" autocomplete="organization" required maxlength="200"></label>
<label class="field" for="f-email-${b.id}"><span>Email</span><input type="email" id="f-email-${b.id}" name="email" autocomplete="email" required maxlength="200"></label>
<label class="field" for="f-msg-${b.id}"><span>Il progetto in poche righe</span><textarea id="f-msg-${b.id}" name="messaggio" rows="4" maxlength="5000"></textarea></label>
<label class="hp" aria-hidden="true">Lascia vuoto <input type="text" name="sito_web" tabindex="-1" autocomplete="off"></label>
<input type="hidden" name="pagina" value="${esc(ctx.path)}">
<button type="submit" class="btn btn-light"><span>Invia la richiesta</span></button>
<p class="form-note" role="status" hidden></p></form>` : ""}
</div></section>`;
  },

  form(d, ctx, b) {
    const id = `t-${b.id}`;
    const def = formDefinition(b);
    const fid = (f) => `m${b.id}-${f.name}`;
    const req = (f) => (f.required ? ' <span class="req" aria-hidden="true">*</span>' : "");
    const help = (f) => (f.help ? `<small id="${fid(f)}-h">${inline(f.help, { highlight: false })}</small>` : "");
    const desc = (f) => (f.help ? ` aria-describedby="${fid(f)}-h"` : "");
    const auto = (f) => {
      const l = f.label.toLowerCase();
      if (f.type === "email") return "email";
      if (f.type === "telefono") return "tel";
      if (/^cap\b/.test(l)) return "postal-code";
      return "off";
    };
    let open = false, html = "";
    for (const f of def.fields) {
      if (f.type === "sezione") {
        html += `${open ? "</fieldset>" : ""}<fieldset class="form-section"><legend>${esc(f.label)}</legend>${f.help ? `<p class="form-section-help">${inline(f.help, { highlight: false })}</p>` : ""}`;
        open = true; continue;
      }
      if (f.type === "nota") { html += `<p class="form-note-text">${inline(f.help || f.label, { highlight: false })}</p>`; continue; }
      const cls = `field${f.half ? " half" : ""}`;
      const rq = f.required ? " required" : "";
      if (f.type === "casella") {
        html += `<div class="${cls} check"><label for="${fid(f)}"><input type="checkbox" id="${fid(f)}" name="${f.name}" value="1"${rq}${desc(f)}> <span>${esc(f.label)}${req(f)}</span></label>${help(f)}</div>`;
      } else if (f.type === "scelta") {
        html += `<fieldset class="${cls} choices"${desc(f)}><legend>${esc(f.label)}${req(f)}</legend>${f.options.map((o, i) => `<label><input type="checkbox" name="${f.name}" value="${esc(o)}"${i === 0 && f.required ? ' data-one-required="1"' : ""}> ${esc(o)}</label>`).join("")}${help(f)}</fieldset>`;
      } else {
        let input;
        if (f.type === "menu") input = `<select id="${fid(f)}" name="${f.name}"${rq}${desc(f)}><option value="">Seleziona…</option>${f.options.map((o) => `<option>${esc(o)}</option>`).join("")}</select>`;
        else if (f.type === "testo-lungo") input = `<textarea id="${fid(f)}" name="${f.name}" rows="4" maxlength="5000"${rq}${desc(f)}></textarea>`;
        else input = `<input type="${f.type === "email" ? "email" : f.type === "telefono" ? "tel" : "text"}" id="${fid(f)}" name="${f.name}" maxlength="300" autocomplete="${auto(f)}"${rq}${desc(f)}>`;
        html += `<div class="${cls}"><label for="${fid(f)}">${esc(f.label)}${req(f)}</label>${input}${help(f)}</div>`;
      }
    }
    if (open) html += "</fieldset>";
    // un documento caricato nel pannello compare solo quando il file c'è davvero (niente link rotti)
    const docs = (d.documents || []).filter((x) => x.label && safeUrl(x.link)
      && (!/^\/documenti\//.test(x.link) || existsSync(path.join(DOCS_DIR, path.basename(x.link)))));
    const consent = def.consent ? `<div class="field check consent"><label for="m${b.id}-consenso"><input type="checkbox" id="m${b.id}-consenso" name="consenso" value="1" required> <span>${inline(def.consent, { highlight: false })} <span class="req" aria-hidden="true">*</span></span></label></div>` : "";
    const docList = docs.length ? `<ul class="form-docs">${docs.map((x) => `<li><a href="${esc(safeUrl(x.link))}"${/^https?:/i.test(x.link) ? ' rel="noopener" target="_blank"' : ""}>${esc(x.label)}</a></li>`).join("")}</ul>` : "";
    const hasReq = def.fields.some((f) => f.required) || def.consent;
    return `<section class="block-form bg-${esc(d.background || "chiaro")}"${anchorAttr(d, "modulo")}${d.title ? ` aria-labelledby="${id}"` : ""}><div class="wrap narrow">
${d.title || d.kicker ? `<header class="section-head">${kickerHtml(d.kicker)}${d.title ? heading(ctx, d.title, { id }) : ""}</header>` : ""}
${d.intro ? `<div class="prose form-intro">${rich(d.intro)}</div>` : ""}
<form id="modulo-${b.id}" class="cms-form" action="${FORM_ACTION}" method="post" data-success="${esc(def.success)}">
${hasReq ? '<p class="form-required-note">I campi con <span class="req">*</span> sono obbligatori.</p>' : ""}
<div class="form-grid">${html}</div>
${consent}${docList}
<label class="hp" aria-hidden="true">Lascia vuoto <input type="text" name="sito_web" tabindex="-1" autocomplete="off"></label>
<input type="hidden" name="modulo" value="${b.id}">
<input type="hidden" name="pagina" value="${esc(ctx.path)}">
<button type="submit" class="btn btn-primary"><span>${esc(d.submitLabel || "Invia")}</span></button>
<p class="form-note" role="status" hidden></p></form>
</div></section>`;
  },

  text(d, ctx, b) {
    const id = `t-${b.id}`;
    return `<section class="block-text bg-${esc(d.background || "chiaro")}"${anchorAttr(d)}${d.title ? ` aria-labelledby="${id}"` : ""}><div class="wrap narrow">
${kickerHtml(d.kicker)}${d.title ? heading(ctx, d.title, { id }) : ""}<div class="prose" data-reveal>${rich(d.body)}</div></div></section>`;
  },

  textImage(d, ctx, b) {
    const id = `t-${b.id}`;
    return `<section class="block-text-image bg-${esc(d.background || "chiaro")} side-${d.imageSide === "sinistra" ? "left" : "right"}"${anchorAttr(d)}${d.title ? ` aria-labelledby="${id}"` : ""}><div class="wrap ti-grid">
<div class="ti-text">${kickerHtml(d.kicker)}${d.title ? heading(ctx, d.title, { id }) : ""}<div class="prose" data-reveal>${rich(d.body)}</div>${button(d.buttonLabel, d.buttonLink) ? `<div class="ti-actions" data-reveal>${button(d.buttonLabel, d.buttonLink)}</div>` : ""}</div>
<div class="ti-image reveal-clip">${picture(d.image, { sizes: "(max-width: 860px) 100vw, 580px" })}</div></div></section>`;
  },

  image(d) {
    const pic = picture(d.image, { sizes: d.size === "intero" ? "100vw" : "(max-width: 1200px) 100vw, 1100px" });
    if (!pic) return "";
    return `<figure class="block-image size-${esc(d.size || "largo")}"><div class="${d.size === "intero" ? "" : "wrap"}"><div class="reveal-clip">${pic}</div>${d.caption ? `<figcaption>${esc(d.caption)}</figcaption>` : ""}</div></figure>`;
  },

  gallery(d, ctx, b) {
    const id = `t-${b.id}`;
    const items = (d.items || []).filter((i) => i.image);
    if (!items.length && !d.title) return "";
    const cols = ["2", "3", "4"].includes(String(d.columns)) ? d.columns : "3";
    return `<section class="block-gallery"${anchorAttr(d)}${d.title ? ` aria-labelledby="${id}"` : ""}><div class="wrap">
${d.title || d.kicker ? `<header class="section-head">${kickerHtml(d.kicker)}${d.title ? heading(ctx, d.title, { id }) : ""}</header>` : ""}
<div class="gallery-grid cols-${cols}">${items.map((it) => `<figure class="reveal-clip">${picture(it.image, { sizes: `(max-width: 640px) 100vw, ${Math.round(100 / cols)}vw` })}${it.caption ? `<figcaption>${esc(it.caption)}</figcaption>` : ""}</figure>`).join("")}</div>
</div></section>`;
  },

  cta(d, ctx) {
    return `<section class="block-cta bg-${esc(d.background || "blu")}"><div class="wrap cta-inner">
<div>${heading(ctx, d.title, { cls: "" })}${d.text ? `<p data-reveal>${inline(d.text, { highlight: false })}</p>` : ""}</div>
${button(d.buttonLabel, d.buttonLink, d.background === "chiaro" || d.background === "grigio" ? "btn btn-primary" : "btn btn-light")}</div></section>`;
  },
};

function anchorAttr(d, fallback = "") {
  const a = slugId(d.anchor || fallback);
  return a ? ` id="${a}"` : "";
}

// ---------- pagina completa ----------
let cssCache = null;
export function siteCss() {
  if (!cssCache || process.env.NODE_ENV !== "production") cssCache = readFileSync(path.join(ASSETS_DIR, "style.css"), "utf8");
  return cssCache;
}

export function pagePath(page) { return page.slug ? `/${page.slug}/` : "/"; }

export function renderPage({ page, blocks, settings, pages, mode = "static", css, scriptSrc = "/assets/script.js" }) {
  const s = settings;
  const siteUrl = (s.siteUrl || "").replace(/\/$/, "");
  const p = pagePath(page);
  const host = siteUrl.replace(/^https?:\/\//, "").replace(/^www\./, "") || "archimedialab.it";
  const ctx = { h1Used: false, faq: [], settings: s, path: p, host };
  const body = blocks.filter((b) => b.visible).map((b) => {
    const fn = R[b.type];
    const html = fn ? fn(b.data || {}, ctx, b) : "";
    // in anteprima ogni blocco è marcato, così il pannello può scorrere fino al blocco che stai modificando
    return mode === "preview" && html ? `<div data-bid="${b.id}" style="display:contents">${html}</div>` : html;
  }).join("\n");

  const title = page.meta_title || `${page.title} | ${s.siteName || ""}`;
  const desc = page.meta_description || s.description || "";
  const ogMedia = getMedia(Number(page.og_image || s.ogImage || 0));
  const ogImage = ogMedia ? `${siteUrl}${mediaUrl(ogMedia, Math.max(...ogMedia.sizes))}` : `${siteUrl}/assets/img/og-archimedialab.jpg`;

  // dati strutturati
  const org = {
    "@type": ["Organization", "ProfessionalService"], "@id": `${siteUrl}/#azienda`,
    name: s.siteName, legalName: s.legalName || undefined, description: s.description || undefined, url: `${siteUrl}/`,
    logo: `${siteUrl}/assets/img/archimedialab-logo.png`, image: ogImage,
    email: s.email || undefined, telephone: s.phone || undefined, foundingDate: s.foundingYear || undefined,
    vatID: s.vat || undefined,
    address: s.street ? { "@type": "PostalAddress", streetAddress: s.street, postalCode: s.postalCode, addressLocality: s.city, addressRegion: s.region, addressCountry: "IT" } : undefined,
    sameAs: (s.social || []).map((x) => x.url).filter(Boolean),
  };
  const graph = [org];
  if (!page.slug) graph.push({ "@type": "WebSite", "@id": `${siteUrl}/#sito`, url: `${siteUrl}/`, name: s.siteName, inLanguage: "it-IT", publisher: { "@id": `${siteUrl}/#azienda` } });
  else graph.push({ "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
    { "@type": "ListItem", position: 2, name: page.title, item: `${siteUrl}${p}` }] });
  if (ctx.faq.length) graph.push({ "@type": "FAQPage", mainEntity: ctx.faq.map((q) => ({ "@type": "Question", name: plain(q.question), acceptedAnswer: { "@type": "Answer", text: plain(q.answer) } })) });
  const ld = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");

  const nav = (s.nav || []).map((n) => {
    const href = safeUrl(n.link);
    return href ? `<li><a href="${esc(href)}"${n.cta ? ' class="nav-cta"' : ""}>${esc(n.label)}</a></li>` : "";
  }).join("");
  const footerLinks = (s.footerLinks || []).map((l) => safeUrl(l.link) ? `<li><a href="${esc(safeUrl(l.link))}">${esc(l.label)}</a></li>` : "").join("")
    + (safeUrl(s.privacyUrl) ? `<li><a href="${esc(safeUrl(s.privacyUrl))}">Privacy policy</a></li>` : "");
  const social = (s.social || []).filter((x) => safeUrl(x.url)).map((x) => `<a href="${esc(safeUrl(x.url))}" rel="noopener">${esc(x.label)}</a>`).join(" &middot; ");
  const robots = page.noindex || page.status !== "published" || mode === "preview" ? "noindex, nofollow" : "index, follow, max-image-preview:large";

  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(siteUrl + p)}">
<meta name="robots" content="${robots}">
<meta name="theme-color" content="#111111">
<meta property="og:type" content="website">
<meta property="og:locale" content="it_IT">
<meta property="og:site_name" content="${esc(s.siteName || "")}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(siteUrl + p)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/urbanist-latin.woff2" as="font" type="font/woff2" crossorigin>
<style>${css ?? siteCss()}</style>
<script>document.documentElement.classList.add("js");</script>
<script src="${scriptSrc}" defer></script>
<link rel="icon" href="/assets/favicon.ico" sizes="48x48">
<link rel="icon" href="/assets/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="manifest" href="/assets/site.webmanifest">
<script type="application/ld+json">${ld}</script>
</head>
<body>
${mode === "preview" ? '<div class="preview-bar">Anteprima &middot; le modifiche diventano visibili sul sito solo dopo "Pubblica"</div>' : ""}
<a class="skip" href="#contenuto">Vai al contenuto</a>
<div class="read-progress" aria-hidden="true"></div>
<header class="site-header"><div class="wrap header-inner">
<a href="/" class="logo"><picture><source type="image/webp" srcset="/assets/img/archimedialab-30.webp 1x, /assets/img/archimedialab-60.webp 2x"><img class="brand" src="/assets/img/archimedialab-30.png" srcset="/assets/img/archimedialab-60.png 2x" width="307" height="30" alt="${esc(s.siteName || "")}" fetchpriority="high"></picture></a>
<nav class="main-nav" aria-label="Menu principale"><button class="nav-toggle" aria-expanded="false" aria-controls="menu"><span class="sr-only">Apri il menu</span><span></span><span></span></button><ul id="menu">${nav}</ul></nav>
</div></header>
<main id="contenuto">
${body}
</main>
<footer class="site-footer"><div class="wrap footer-inner"><div>
<picture><source type="image/webp" srcset="/assets/img/archimedialab-bianco-72.webp"><img class="brand footer-brand" src="/assets/img/archimedialab-bianco-72.png" width="738" height="72" alt="${esc(s.siteName || "")}" loading="lazy" decoding="async"></picture>
<p><strong>${esc(s.siteName || "")}</strong>${s.foundingYear ? ` &middot; Web agency a ${esc(s.city || "")} dal ${esc(s.foundingYear)}` : ""}${s.legalName ? ` &middot; un marchio di ${esc(s.legalName)}` : ""}</p>
<p>${[s.legalName, s.street && `${s.street}, ${s.postalCode || ""} ${s.city || ""}`, s.vat && `P.IVA ${s.vat}`].filter(Boolean).map(esc).join(" &middot; ")}${s.email ? ` &middot; <a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : ""}${s.phone ? ` &middot; <a href="tel:${esc(s.phone.replace(/[^\d+]/g, ""))}">${esc(s.phone)}</a>` : ""}</p>
${social ? `<p>${social}</p>` : ""}
</div>${footerLinks ? `<nav aria-label="Link utili"><ul class="footer-links">${footerLinks}</ul></nav>` : ""}</div></footer>
</body>
</html>`;
}
