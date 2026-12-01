// Pannello ArchimediaLAB: JavaScript senza framework. Il DOM si costruisce con el(): nessun HTML inserito "a mano".
const app = document.getElementById("app");
const modal = document.getElementById("modal");
const state = { user: null, schema: null, pages: [], media: [], status: {}, previewMode: "desktop" };

// ---------------- utilità ----------------
function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k === "class") n.className = v;
    else if (k === "value") n.value = v;
    else if (k === "checked") n.checked = !!v;
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) n.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return n;
}
async function api(path, { method = "GET", body, form } = {}) {
  const opt = { method, headers: { "X-CMS": "1" }, credentials: "same-origin" };
  if (form) opt.body = form;
  else if (body !== undefined) { opt.headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(body); }
  const res = await fetch(`/api/admin${path}`, opt);
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !["/sessione", "/login"].includes(path)) { state.user = null; renderLogin(); throw new Error("Sessione scaduta: accedi di nuovo."); }
  if (!res.ok) throw new Error(data.error || "Operazione non riuscita.");
  return data;
}
let toastTimer;
function toast(msg, err = false) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.className = `show${err ? " err" : ""}`;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.className = ""), err ? 5000 : 2600);
}
const guard = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { toast(e.message, true); } };
const debounce = (fn, ms) => { let t; const d = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; d.flush = () => { clearTimeout(t); fn(); }; return d; };
const thumb = (m) => (m ? `/media/${m.folder}/${m.sizes[0]}.webp` : "");
const mediaById = (id) => state.media.find((m) => m.id === Number(id));
const pageUrl = (p) => (p.slug ? `/${p.slug}/` : "/");
const plain = (s) => String(s || "").replace(/\*+/g, "").replace(/\n/g, " ").trim();
function confirmBox(title, text, okLabel = "Elimina") {
  return new Promise((resolve) => {
    openModal(title, el("p", {}, text), [
      el("button", { class: "btn", onclick: () => { closeModal(); resolve(false); } }, "Annulla"),
      el("button", { class: "btn btn-danger", onclick: () => { closeModal(); resolve(true); } }, okLabel),
    ], { narrow: true });
  });
}
function openModal(title, body, foot = [], { narrow = false } = {}) {
  modal.replaceChildren(
    el("div", { class: "modal-head" }, el("h2", {}, title), el("button", { class: "icon-btn", "aria-label": "Chiudi", onclick: closeModal }, "✕")),
    el("div", { class: "modal-body" }, body),
    foot.length ? el("div", { class: "modal-foot" }, foot) : null,
  );
  modal.style.width = narrow ? "min(480px, calc(100vw - 32px))" : "";
  if (!modal.open) modal.showModal();
}
function closeModal() { if (modal.open) modal.close(); }

// ---------------- avvio e accesso ----------------
async function boot() {
  const s = await api("/sessione");
  if (!s.user) return renderLogin(s.setup);
  state.user = s.user;
  await loadBase();
  window.addEventListener("hashchange", route);
  route();
}
async function loadBase() {
  [state.schema, state.pages, state.media] = await Promise.all([api("/schema"), api("/pagine"), api("/immagini")]);
  await refreshStatus();
}
function renderLogin(setup) {
  const err = el("p", { class: "small", style: "color:var(--rosso)", hidden: true });
  const form = el("form", { onsubmit: guard(async (e) => {
    e.preventDefault();
    err.hidden = true;
    try {
      await api("/login", { method: "POST", body: { email: form.email.value, password: form.password.value } });
      location.hash = location.hash || "#/pagine";
      boot();
    } catch (x) { err.textContent = x.message; err.hidden = false; }
  }) },
  el("img", { src: "/assets/img/archimedialab-60.png", alt: "ArchimediaLAB" }),
  el("h1", {}, "Accedi al pannello"),
  setup ? el("p", { class: "small muted" }, "Non c'è ancora nessun utente. Crealo dal server con: npm run crea-utente -- tua@email.it") : null,
  el("div", { class: "field" }, el("label", { for: "email" }, "Email o nome utente"), el("input", { id: "email", name: "email", type: "text", autocomplete: "username", autocapitalize: "off", spellcheck: "false", required: true })),
  el("div", { class: "field" }, el("label", { for: "password" }, "Password"), el("input", { id: "password", name: "password", type: "password", autocomplete: "current-password", required: true })),
  err,
  el("button", { class: "btn btn-primary", type: "submit" }, "Accedi"));
  app.replaceChildren(el("div", { class: "login" }, form));
}

// ---------------- struttura e navigazione ----------------
async function refreshStatus() {
  state.status = await api("/stato");
  const s = document.querySelector(".pub-state");
  if (s) paintStatus(s);
  const b = document.querySelector(".side .badge");
  if (b) { b.textContent = state.status.unread; b.hidden = !state.status.unread; }
}
function paintStatus(node) {
  const { pending, published, maintenanceOnline } = state.status;
  node.className = `pub-state${pending ? " pending" : ""}`;
  node.textContent = pending ? "Modifiche da pubblicare" : published ? `Pubblicato ${new Date(published).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" })}` : "Mai pubblicato";
  const pill = document.querySelector(".mnt-pill");
  if (pill) pill.hidden = !maintenanceOnline;
}
const doPublish = guard(async (btn) => {
  btn.disabled = true; btn.textContent = "Pubblicazione…";
  try {
    if (state.pendingSave) await state.pendingSave(); // prima si salvano le modifiche ancora in sospeso
    const r = await api("/pubblica", { method: "POST" });
    toast(r.online
      ? `Sito pubblicato online: ${r.pages} ${r.pages === 1 ? "pagina" : "pagine"}, ${r.uploaded} file caricati.`
      : `Sito pubblicato: ${r.pages} ${r.pages === 1 ? "pagina" : "pagine"}.`);
    await refreshStatus();
  } finally { btn.disabled = false; btn.textContent = "Pubblica"; }
});

function shell(active, title, actions, content) {
  const nav = [["pagine", "Pagine"], ["immagini", "Immagini"], ["documenti", "Documenti"], ["messaggi", "Messaggi"], ["reindirizzamenti", "Reindirizzamenti"], ["impostazioni", "Impostazioni"], ["account", "Account"]];
  const side = el("aside", { class: "side" },
    el("div", { class: "brand" }, el("img", { src: "/assets/img/archimedialab-bianco-72.png", alt: "ArchimediaLAB" }), el("span", {}, "Pannello del sito")),
    el("nav", { "aria-label": "Sezioni del pannello" }, nav.map(([k, label]) => el("a", { href: `#/${k}`, class: active === k ? "on" : "" }, label,
      k === "messaggi" ? el("span", { class: "badge", hidden: !state.status.unread }, state.status.unread || "") : null))),
    el("div", { class: "foot" }, el("span", {}, state.user.email), el("button", { class: "link-btn", onclick: guard(async () => { await api("/logout", { method: "POST" }); location.reload(); }) }, "Esci")));
  const status = el("span", { class: "pub-state" }); paintStatus(status);
  const pubBtn = el("button", { class: "btn btn-primary", onclick: (e) => doPublish(e.currentTarget) }, "Pubblica");
  const top = el("header", { class: "topbar" },
    el("div", { class: "row" }, el("button", { class: "icon-btn menu-toggle", "aria-label": "Menu", onclick: () => side.classList.toggle("open") }, "☰"), el("h1", {}, title)),
    el("div", { class: "actions" }, actions,
      el("a", { class: "mnt-pill", href: "#/impostazioni", title: "Il sito online mostra la pagina di manutenzione", hidden: !state.status.maintenanceOnline }, "Sito in manutenzione"),
      status, el("a", { class: "btn", href: "/", target: "_blank", rel: "noopener" }, "Vedi sito"), pubBtn));
  app.replaceChildren(el("div", { class: "shell" }, side, el("div", { class: "main" }, top, el("div", { class: "content" }, content))));
}

function route() {
  closeModal();
  // uscendo dalle Impostazioni, le modifiche in sospeso vengono salvate
  if (state.pendingSave) { const p = state.pendingSave; state.pendingSave = null; p().catch((e) => toast(e.message, true)); }
  const [, section = "pagine", id] = (location.hash || "#/pagine").split("/");
  ({ pagine: () => (id ? viewEditor(+id) : viewPages()), immagini: viewMedia, documenti: viewDocs, messaggi: viewMessages, reindirizzamenti: viewRedirects, impostazioni: viewSettings, account: viewAccount }[section] || viewPages)();
}

// ---------------- campi dei moduli ----------------
function linkOptions() {
  const opts = state.pages.map((p) => pageUrl(p));
  for (const a of state.anchors || []) opts.push(`/#${a}`);
  return el("datalist", { id: "link-options" }, [...new Set(opts)].map((o) => el("option", { value: o })));
}
let fid = 0;
function renderField(f, value, onChange) {
  const id = `f${++fid}`;
  const help = f.help ? el("span", { class: "help" }, f.help) : null;
  const wrap = (input, extra) => el("div", { class: "field" }, el("label", { for: id }, f.label), extra, input, help);
  switch (f.type) {
    case "text": case "link":
      return wrap(el("input", { id, type: "text", value: value ?? "", list: f.type === "link" ? "link-options" : null, placeholder: f.type === "link" ? "/pagina/ oppure /#ancora oppure https://…" : null, oninput: (e) => onChange(e.target.value) }));
    case "textarea":
      return wrap(el("textarea", { id, rows: f.rows || 3, oninput: (e) => onChange(e.target.value) }, value ?? ""));
    case "lines":
      return wrap(el("textarea", { id, rows: Math.max(3, (value || []).length + 1), oninput: (e) => onChange(e.target.value.split("\n").map((s) => s.trim()).filter(Boolean)) }, (value || []).join("\n")));
    case "richtext": {
      const ta = el("textarea", { id, rows: 8, oninput: (e) => onChange(e.target.value) }, value ?? "");
      const wrapSel = (before, after = before, placeholder = "testo") => {
        const { selectionStart: a, selectionEnd: b, value: v } = ta;
        const sel = v.slice(a, b) || placeholder;
        ta.setRangeText(before + sel + after, a, b, "end"); ta.focus(); onChange(ta.value);
      };
      const tools = el("div", { class: "toolbar" },
        el("button", { type: "button", onclick: () => wrapSel("**") }, "Grassetto"),
        el("button", { type: "button", onclick: () => { const u = prompt("Indirizzo del link (es. /chi-siamo/ o https://…)"); if (u) wrapSel("[", `](${u})`, "testo del link"); } }, "Link"),
        el("button", { type: "button", onclick: () => wrapSel("\n- ", "", "voce di elenco") }, "Elenco"),
        el("button", { type: "button", onclick: () => wrapSel("\n\n## ", "\n\n", "Sottotitolo") }, "Sottotitolo"));
      return el("div", { class: "field" }, el("label", { for: id }, f.label), tools, ta,
        el("span", { class: "help" }, "Lascia una riga vuota tra i paragrafi. **grassetto**, [testo](link), \"- \" per gli elenchi, \"## \" per i sottotitoli."));
    }
    case "select":
      return wrap(el("select", { id, onchange: (e) => onChange(e.target.value) }, f.options.map(([v, l]) => el("option", { value: v, selected: String(value ?? f.options[0][0]) === v }, l))));
    case "checkbox":
      return el("label", { class: "check" }, el("input", { type: "checkbox", checked: !!value, onchange: (e) => onChange(e.target.checked) }), f.label);
    case "image": {
      const box = el("div", { class: "img-field" });
      const paint = (v) => {
        const m = mediaById(v);
        box.replaceChildren(
          m ? el("img", { src: thumb(m), alt: "" }) : el("span", { class: "ph" }, "nessuna"),
          el("span", { class: "meta" }, m ? m.name : "Nessuna immagine scelta"),
          el("button", { type: "button", class: "btn btn-sm", onclick: () => pickMedia((mid) => { onChange(mid); paint(mid); }) }, m ? "Cambia" : "Scegli"),
          m ? el("button", { type: "button", class: "btn btn-sm", onclick: () => { onChange(null); paint(null); } }, "Rimuovi") : null);
      };
      paint(value);
      return el("div", { class: "field" }, el("span", { class: "lbl" }, f.label), box, help);
    }
    case "list": return renderList(f, value, onChange);
    default: return el("p", {}, `Campo non gestito: ${f.type}`);
  }
}
function renderList(f, value, onChange) {
  const items = Array.isArray(value) ? value : [];
  const box = el("div", { class: "list-field" });
  const titleOf = (it, i) => plain(it[f.fields.find((x) => x.type === "text")?.name] || "") || `${f.itemLabel || "Voce"} ${i + 1}`;
  const paint = (openIndex = -1) => {
    box.replaceChildren(...items.map((it, i) => {
      const head = el("div", { class: "list-item-head" }, el("span", { class: "t" }, titleOf(it, i)),
        el("button", { type: "button", class: "icon-btn", title: "Sposta su", disabled: i === 0, onclick: (e) => { e.stopPropagation(); [items[i - 1], items[i]] = [items[i], items[i - 1]]; onChange(items); paint(i - 1); } }, "↑"),
        el("button", { type: "button", class: "icon-btn", title: "Sposta giù", disabled: i === items.length - 1, onclick: (e) => { e.stopPropagation(); [items[i + 1], items[i]] = [items[i], items[i + 1]]; onChange(items); paint(i + 1); } }, "↓"),
        el("button", { type: "button", class: "icon-btn danger", title: "Elimina", onclick: (e) => { e.stopPropagation(); items.splice(i, 1); onChange(items); paint(); } }, "✕"));
      const body = el("div", { class: "list-item-body" }, f.fields.map((sf) => renderField(sf, it[sf.name], (v) => {
        it[sf.name] = v; onChange(items);
        if (sf.type === "text") head.querySelector(".t").textContent = titleOf(it, i);
      })));
      const item = el("div", { class: `list-item${i === openIndex ? " open" : ""}` }, head, body);
      head.addEventListener("click", () => item.classList.toggle("open"));
      return item;
    }), el("button", { type: "button", class: "add-btn", onclick: () => { items.push({}); onChange(items); paint(items.length - 1); } }, `+ Aggiungi ${(f.itemLabel || "voce").toLowerCase()}`));
  };
  paint();
  return el("div", { class: "field" }, el("span", { class: "lbl" }, f.label), box, f.help ? el("span", { class: "help" }, f.help) : null);
}

// ---------------- pagine ----------------
async function viewPages() {
  state.pages = await api("/pagine");
  const rows = state.pages.map((p, i) => el("tr", {},
    el("td", { class: "t" }, el("a", { href: `#/pagine/${p.id}` }, p.title), el("div", { class: "small muted" }, pageUrl(p))),
    el("td", {}, el("span", { class: `pill ${p.status === "published" ? "pub" : "draft"}` }, p.status === "published" ? "Pubblicata" : "Bozza")),
    el("td", { class: "hide-sm muted" }, `${p.blocks} blocchi`),
    el("td", { style: "text-align:right" }, el("div", { class: "row", style: "justify-content:flex-end" },
      el("button", { class: "icon-btn", title: "Sposta su", disabled: i === 0, onclick: guard(() => movePage(i, -1)) }, "↑"),
      el("button", { class: "icon-btn", title: "Sposta giù", disabled: i === state.pages.length - 1, onclick: guard(() => movePage(i, 1)) }, "↓"),
      el("a", { class: "btn btn-sm", href: `#/pagine/${p.id}` }, "Modifica"),
      el("button", { class: "btn btn-sm", onclick: guard(async () => { const n = await api(`/pagine/${p.id}/duplica`, { method: "POST" }); toast("Pagina duplicata come bozza."); location.hash = `#/pagine/${n.id}`; }) }, "Duplica"),
      p.slug ? el("button", { class: "btn btn-sm btn-danger", onclick: guard(async () => {
        if (!(await confirmBox("Eliminare la pagina?", `"${p.title}" e tutti i suoi blocchi verranno eliminati. Dal sito sparirà alla prossima pubblicazione.`))) return;
        await api(`/pagine/${p.id}`, { method: "DELETE" }); toast("Pagina eliminata."); refreshStatus(); viewPages();
      }) }, "Elimina") : null))));
  shell("pagine", "Pagine", el("button", { class: "btn", onclick: newPageDialog }, "+ Nuova pagina"),
    el("div", { class: "table-wrap" }, el("table", { class: "list" },
      el("thead", {}, el("tr", {}, el("th", {}, "Pagina"), el("th", {}, "Stato"), el("th", { class: "hide-sm" }, "Contenuto"), el("th", {}))),
      el("tbody", {}, rows))),
    el("p", { class: "small muted", style: "margin-top:14px" }, "L'ordine delle pagine è quello della sitemap. Il menu del sito si modifica in Impostazioni."));
}
async function movePage(i, dir) {
  const ids = state.pages.map((p) => p.id);
  [ids[i], ids[i + dir]] = [ids[i + dir], ids[i]];
  await api("/ordine-pagine", { method: "PUT", body: { ids } });
  viewPages();
}
function newPageDialog() {
  const t = el("input", { id: "np-title", type: "text", required: true, placeholder: "Es. Siti WordPress a Bologna" });
  const s = el("input", { id: "np-slug", type: "text", placeholder: "si compila da solo" });
  let touched = false;
  t.addEventListener("input", () => { if (!touched) s.value = t.value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); });
  s.addEventListener("input", () => (touched = true));
  openModal("Nuova pagina", el("div", {},
    el("div", { class: "field" }, el("label", { for: "np-title" }, "Nome della pagina"), t),
    el("div", { class: "field" }, el("label", { for: "np-slug" }, "Indirizzo"), s, el("span", { class: "help" }, "La pagina sarà su /indirizzo/. Nasce come bozza: la pubblichi quando è pronta."))),
  [el("button", { class: "btn", onclick: closeModal }, "Annulla"),
    el("button", { class: "btn btn-primary", onclick: guard(async () => {
      if (!t.value.trim()) return toast("Scrivi il nome della pagina.", true);
      const p = await api("/pagine", { method: "POST", body: { title: t.value.trim(), slug: s.value.trim() || t.value } });
      closeModal(); state.pages = await api("/pagine"); refreshStatus(); location.hash = `#/pagine/${p.id}`;
    }) }, "Crea pagina")]);
  t.focus();
}

// ---------------- editor di pagina ----------------
async function viewEditor(id) {
  const { page, blocks } = await api(`/pagine/${id}`);
  state.pages = await api("/pagine");
  state.anchors = (await Promise.all(state.pages.filter((p) => p.slug === "").map((p) => api(`/pagine/${p.id}`))))
    .flatMap((r) => r.blocks.map((b) => b.data.anchor).filter(Boolean));
  const B = state.schema.blocks;
  const list = el("div", { class: "blocks" });
  const iframe = el("iframe", { title: "Anteprima della pagina", src: `/anteprima/${page.id}` });
  let lastBlock = null;
  const reloadPreview = () => {
    let y = 0;
    try { y = iframe.contentWindow.scrollY; } catch {}
    iframe.onload = () => {
      try {
        const w = iframe.contentWindow;
        const target = lastBlock && w.document.querySelector(`[data-bid="${lastBlock}"] > *`);
        if (target) target.scrollIntoView({ block: "start" }); else w.scrollTo(0, y);
      } catch {}
    };
    iframe.src = `/anteprima/${page.id}?t=${Date.now()}`;
  };
  const previewBox = el("div", { class: `preview${state.previewMode === "mobile" ? " mobile" : ""}` },
    el("div", { class: "preview-bar" }, el("strong", {}, "Anteprima"), el("span", { class: "spacer" }),
      el("div", { class: "seg" }, ["desktop", "mobile"].map((m) => el("button", { class: state.previewMode === m ? "on" : "", onclick: (e) => {
        state.previewMode = m; previewBox.classList.toggle("mobile", m === "mobile");
        e.currentTarget.parentElement.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === e.currentTarget));
      } }, m === "desktop" ? "Computer" : "Telefono"))),
      el("a", { class: "btn btn-sm", href: `/anteprima/${page.id}`, target: "_blank", rel: "noopener" }, "Apri")),
    el("div", { class: "preview-frame" }, iframe));

  // impostazioni della pagina + anteprima su Google
  const pdata = { ...page, noindex: !!page.noindex };
  const serp = el("div", { class: "serp" });
  const paintSerp = () => {
    const site = "archimedialab.it";
    serp.replaceChildren(el("div", { class: "u" }, `${site}${pageUrl(pdata)}`), el("div", { class: "ti" }, pdata.meta_title || pdata.title), el("div", { class: "de" }, pdata.meta_description || "Aggiungi una descrizione: Google la mostra sotto il titolo."));
  };
  paintSerp();
  const settingsBody = el("div", { class: "block-body" }, state.schema.page.map((f) => {
    const node = renderField(f, pdata[f.name], (v) => { pdata[f.name] = v; paintSerp(); counter(); });
    if (f.name === "slug" && page.slug === "") node.querySelector("input").disabled = true;
    return node;
  }), serp,
  el("div", { class: "row", style: "margin-top:14px" }, el("button", { class: "btn btn-primary", onclick: guard(async () => {
    const upd = await api(`/pagine/${page.id}`, { method: "PUT", body: pdata });
    Object.assign(pdata, upd, { noindex: !!upd.noindex });
    toast("Impostazioni della pagina salvate."); refreshStatus(); reloadPreview();
    document.querySelector(".topbar h1").textContent = upd.title;
  }) }, "Salva impostazioni pagina")));
  const counter = () => {
    for (const [name, max] of [["meta_title", 60], ["meta_description", 160]]) {
      const f = state.schema.page.find((x) => x.name === name);
      const field = [...settingsBody.querySelectorAll(".field")].find((n) => n.querySelector("label")?.textContent === f.label);
      if (!field) continue;
      let c = field.querySelector(".counter");
      if (!c) { c = el("span", { class: "counter" }); field.append(c); }
      const len = (pdata[name] || "").length;
      c.textContent = `${len} / ${max} caratteri`; c.classList.toggle("warn", len > max);
    }
  };
  counter();
  const settingsCard = el("div", { class: "block" },
    el("div", { class: "block-head" }, el("span", { class: "ty" }, "Pagina"), el("span", { class: "sum" }, "Nome, indirizzo, SEO e stato"), el("span", { class: "chev" }, "›")),
    settingsBody);
  settingsBody.hidden = true;
  settingsCard.querySelector(".block-head").addEventListener("click", () => { settingsBody.hidden = !settingsBody.hidden; settingsCard.classList.toggle("open", !settingsBody.hidden); });

  const addButton = (position) => el("button", { class: "add-btn", onclick: () => pickBlockType(guard(async (type) => {
    const r = await api(`/pagine/${page.id}/blocchi`, { method: "POST", body: { type, position } });
    lastBlock = r.id; toast(`Blocco "${B[type].label}" aggiunto.`); refreshStatus(); await paintBlocks(r.id); reloadPreview();
  })) }, "+ Aggiungi un blocco qui");

  async function paintBlocks(openId) {
    const { blocks: fresh } = await api(`/pagine/${page.id}`);
    list.replaceChildren(...fresh.flatMap((b, i) => [renderBlock(b, i, fresh.length, b.id === openId)]), addButton(null));
    if (!fresh.length) list.prepend(el("div", { class: "empty" }, "La pagina è vuota: aggiungi il primo blocco."));
  }

  function renderBlock(b, i, total, open) {
    const def = B[b.type] || { label: b.type, fields: [] };
    const saved = el("span", { class: "saved" });
    const save = debounce(guard(async () => {
      await api(`/blocchi/${b.id}`, { method: "PUT", body: { data: b.data } });
      saved.textContent = "Salvato"; saved.className = "saved ok"; lastBlock = b.id;
      refreshStatus(); reloadPreview();
    }), 800);
    const summary = () => plain(b.data.title || b.data.name || (b.data.items || [])[0] || b.data.caption || "") || def.description;
    const sum = el("span", { class: "sum" }, summary());
    const body = el("div", { class: "block-body", hidden: !open },
      el("p", { class: "small muted", style: "margin:10px 0 0" }, def.description),
      def.fields.map((f) => renderField(f, b.data[f.name], (v) => { b.data[f.name] = v; saved.textContent = "Modifiche…"; saved.className = "saved"; sum.textContent = summary(); save(); })),
      el("div", { class: "row", style: "margin-top:16px" }, addButton(i + 1)));
    const node = el("div", { class: `block${open ? " open" : ""}${b.visible ? "" : " hidden-block"}`, "data-id": b.id },
      el("div", { class: "block-head" },
        el("span", { class: "drag", title: "Trascina per spostare", draggable: "true" }, "⋮⋮"),
        el("span", { class: "ty" }, def.label), sum, saved,
        el("span", { class: "block-tools" },
          el("button", { class: "icon-btn", title: "Sposta su", disabled: i === 0, onclick: guard((e) => { e.stopPropagation(); return move(i, -1); }) }, "↑"),
          el("button", { class: "icon-btn", title: "Sposta giù", disabled: i === total - 1, onclick: guard((e) => { e.stopPropagation(); return move(i, 1); }) }, "↓"),
          el("button", { class: "icon-btn", title: b.visible ? "Nascondi dal sito" : "Mostra sul sito", onclick: guard(async (e) => {
            e.stopPropagation(); await api(`/blocchi/${b.id}`, { method: "PUT", body: { visible: !b.visible } });
            toast(b.visible ? "Blocco nascosto." : "Blocco di nuovo visibile."); refreshStatus(); await paintBlocks(); reloadPreview();
          }) }, b.visible ? "◉" : "○"),
          el("button", { class: "icon-btn", title: "Duplica", onclick: guard(async (e) => {
            e.stopPropagation(); const r = await api(`/blocchi/${b.id}/duplica`, { method: "POST" }); toast("Blocco duplicato."); refreshStatus(); await paintBlocks(r.id); reloadPreview();
          }) }, "⧉"),
          el("button", { class: "icon-btn danger", title: "Elimina", onclick: guard(async (e) => {
            e.stopPropagation();
            if (!(await confirmBox("Eliminare il blocco?", `Il blocco "${def.label}" verrà eliminato da questa pagina.`))) return;
            await api(`/blocchi/${b.id}`, { method: "DELETE" }); toast("Blocco eliminato."); refreshStatus(); await paintBlocks(); reloadPreview();
          }) }, "✕")),
        el("span", { class: "chev" }, "›")),
      body);
    node.querySelector(".block-head").addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      body.hidden = !body.hidden; node.classList.toggle("open", !body.hidden);
      if (!body.hidden) { lastBlock = b.id; try { iframe.contentWindow.document.querySelector(`[data-bid="${b.id}"] > *`)?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch {} }
    });
    // trascinamento
    const handle = node.querySelector(".drag");
    handle.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/plain", b.id); e.dataTransfer.effectAllowed = "move"; node.classList.add("dragging"); });
    handle.addEventListener("dragend", () => node.classList.remove("dragging"));
    node.addEventListener("dragover", (e) => {
      e.preventDefault();
      const after = e.offsetY > node.offsetHeight / 2;
      node.classList.toggle("drop-after", after); node.classList.toggle("drop-before", !after);
    });
    node.addEventListener("dragleave", () => node.classList.remove("drop-after", "drop-before"));
    node.addEventListener("drop", guard(async (e) => {
      e.preventDefault();
      const after = node.classList.contains("drop-after");
      node.classList.remove("drop-after", "drop-before");
      const dragged = +e.dataTransfer.getData("text/plain");
      if (!dragged || dragged === b.id) return;
      const ids = [...list.querySelectorAll(".block[data-id]")].map((n) => +n.dataset.id).filter((x) => x !== dragged);
      ids.splice(ids.indexOf(b.id) + (after ? 1 : 0), 0, dragged);
      await api(`/pagine/${page.id}/ordine`, { method: "PUT", body: { ids } });
      refreshStatus(); await paintBlocks(); reloadPreview();
    }));
    return node;
  }
  async function move(i, dir) {
    const ids = [...list.querySelectorAll(".block[data-id]")].map((n) => +n.dataset.id);
    [ids[i], ids[i + dir]] = [ids[i + dir], ids[i]];
    await api(`/pagine/${page.id}/ordine`, { method: "PUT", body: { ids } });
    refreshStatus(); await paintBlocks(); reloadPreview();
  }

  shell("pagine", page.title, el("a", { class: "btn", href: "#/pagine" }, "← Tutte le pagine"),
    el("div", { class: "editor" }, el("div", {}, linkOptions(), el("div", { class: "blocks", style: "margin-bottom:10px" }, settingsCard), list), previewBox));
  await paintBlocks();
}

function pickBlockType(onPick) {
  const B = state.schema.blocks;
  openModal("Aggiungi un blocco", el("div", { class: "type-grid" }, Object.entries(B).map(([k, d]) =>
    el("button", { class: "type-card", onclick: () => { closeModal(); onPick(k); } }, el("strong", {}, d.label), el("span", {}, d.description)))));
}

// ---------------- immagini ----------------
function uploadZone(onDone) {
  const input = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp,image/gif,image/avif", multiple: true, hidden: true });
  const zone = el("div", { class: "dropzone" }, "Trascina qui le immagini oppure ", el("button", { type: "button", class: "link-btn", onclick: () => input.click() }, "sceglile dal computer"),
    el("div", { class: "small", style: "margin-top:6px" }, "JPG, PNG, WebP, GIF o AVIF fino a 20 MB. Vengono ottimizzate in WebP in più dimensioni."), input);
  const send = guard(async (files) => {
    if (!files.length) return;
    const form = new FormData();
    [...files].forEach((f) => form.append("file", f));
    zone.firstChild.textContent = `Caricamento di ${files.length} ${files.length === 1 ? "immagine" : "immagini"}… `;
    try {
      const r = await api("/immagini", { method: "POST", form });
      state.media = await api("/immagini");
      if (r.errors?.length) toast(r.errors.join(" "), true); else toast(`${r.media.length} ${r.media.length === 1 ? "immagine caricata" : "immagini caricate"}.`);
      refreshStatus(); onDone(r.media);
    } finally { zone.firstChild.textContent = "Trascina qui le immagini oppure "; }
  });
  input.addEventListener("change", () => send(input.files));
  zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("over"); });
  zone.addEventListener("dragleave", () => zone.classList.remove("over"));
  zone.addEventListener("drop", (e) => { e.preventDefault(); zone.classList.remove("over"); send(e.dataTransfer.files); });
  return zone;
}
function mediaGrid(onClick, selected) {
  if (!state.media.length) return el("div", { class: "empty" }, "Nessuna immagine caricata.");
  return el("div", { class: "media-grid" }, state.media.map((m) => el("button", { type: "button", class: `media-item${m.id === selected ? " sel" : ""}`, onclick: () => onClick(m) },
    el("img", { src: thumb(m), alt: m.alt || "", loading: "lazy" }), el("span", {}, m.name))));
}
function pickMedia(onPick) {
  const body = el("div", {});
  const paint = () => body.replaceChildren(uploadZone((added) => { if (added.length === 1) { closeModal(); onPick(added[0].id); } else paint(); }),
    mediaGrid((m) => { closeModal(); onPick(m.id); }));
  paint();
  openModal("Scegli un'immagine", body);
}
async function viewMedia(selectedId) {
  state.media = await api("/immagini");
  const detail = el("div", { class: "card media-detail" });
  const layout = el("div", { class: "media-layout single" });
  const grid = el("div", {});
  const select = guard(async (m) => {
    layout.classList.remove("single");
    const usage = await api(`/immagini/${m.id}/uso`);
    const alt = el("textarea", { id: "alt", rows: 3 }, m.alt || "");
    detail.replaceChildren(
      el("img", { src: `/media/${m.folder}/${m.sizes[Math.min(1, m.sizes.length - 1)]}.webp`, alt: "" }),
      el("p", { class: "small muted" }, `${m.name} · ${m.width}×${m.height} px · versioni WebP: ${m.sizes.join(", ")} px`),
      el("div", { class: "field" }, el("label", { for: "alt" }, "Testo alternativo"), alt,
        el("span", { class: "help" }, "Descrivi cosa mostra l'immagine: serve a Google e a chi usa un lettore vocale.")),
      el("div", { class: "row", style: "margin-top:12px" },
        el("button", { class: "btn btn-primary", onclick: guard(async () => { const u = await api(`/immagini/${m.id}`, { method: "PUT", body: { alt: alt.value } }); Object.assign(m, u); toast("Testo alternativo salvato."); refreshStatus(); }) }, "Salva"),
        el("span", { class: "spacer" }),
        el("button", { class: "btn btn-danger", onclick: guard(async () => {
          const warn = usage.pages.length ? `È usata in: ${usage.pages.join(", ")}. Lì resterà uno spazio vuoto.` : "Non è usata in nessuna pagina.";
          if (!(await confirmBox("Eliminare l'immagine?", warn))) return;
          await api(`/immagini/${m.id}`, { method: "DELETE" }); toast("Immagine eliminata."); refreshStatus(); viewMedia();
        }) }, "Elimina")),
      el("p", { class: "small muted", style: "margin-top:14px" }, usage.pages.length ? `Usata in: ${usage.pages.join(", ")}` : "Non ancora usata in nessuna pagina."));
    grid.replaceChildren(mediaGrid(select, m.id));
  });
  grid.append(mediaGrid(select));
  layout.append(grid, detail);
  shell("immagini", "Immagini", null, el("div", {}, uploadZone(() => viewMedia()), layout));
}

// ---------------- documenti (PDF) ----------------
async function viewDocs() {
  const docs = await api("/documenti");
  const input = el("input", { type: "file", accept: "application/pdf,.pdf", multiple: true, hidden: true });
  const label = "Trascina qui i PDF oppure ";
  const zone = el("div", { class: "dropzone" }, label, el("button", { type: "button", class: "link-btn", onclick: () => input.click() }, "sceglili dal computer"),
    el("div", { class: "small", style: "margin-top:6px" }, "Solo PDF, fino a 20 MB. Un file con lo stesso nome sostituisce quello già caricato (il link resta uguale)."), input);
  const send = guard(async (files) => {
    if (!files.length) return;
    const form = new FormData();
    [...files].forEach((f) => form.append("file", f));
    zone.firstChild.textContent = "Caricamento… ";
    try {
      const r = await api("/documenti", { method: "POST", form });
      if (r.errors?.length) toast(r.errors.join(" "), true); else toast(r.docs.length === 1 ? `Caricato: ${r.docs[0].url}` : `${r.docs.length} documenti caricati.`);
      refreshStatus(); viewDocs();
    } finally { zone.firstChild.textContent = label; }
  });
  input.addEventListener("change", () => send(input.files));
  zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("over"); });
  zone.addEventListener("dragleave", () => zone.classList.remove("over"));
  zone.addEventListener("drop", (e) => { e.preventDefault(); zone.classList.remove("over"); send(e.dataTransfer.files); });
  const kb = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
  const list = docs.length ? el("div", { class: "card" }, docs.map((d) => el("div", { class: "msg" },
    el("div", { class: "h" }, el("strong", {}, d.name), el("span", { class: "small muted" }, kb(d.size)), el("span", { class: "spacer" }),
      el("button", { class: "btn btn-sm", onclick: guard(async () => { await navigator.clipboard.writeText(d.url); toast(`Link copiato: ${d.url}`); }) }, "Copia link"),
      el("a", { class: "btn btn-sm", href: d.url, target: "_blank", rel: "noopener" }, "Apri"),
      el("button", { class: "btn btn-sm btn-danger", onclick: guard(async () => {
        if (!(await confirmBox("Eliminare il documento?", d.usedIn.length ? `È collegato in: ${d.usedIn.join(", ")}. Il link smetterà di funzionare.` : d.name))) return;
        await api(`/documenti/${encodeURIComponent(d.name)}`, { method: "DELETE" }); toast("Documento eliminato."); refreshStatus(); viewDocs();
      }) }, "Elimina")),
    el("p", { class: "small" }, "Link da usare nei blocchi: ", el("code", {}, d.url)),
    d.usedIn.length ? el("p", { class: "small muted" }, `Collegato in: ${d.usedIn.join(", ")}`) : el("p", { class: "small muted" }, "Non ancora collegato in nessuna pagina."))))
    : el("div", { class: "empty" }, "Nessun documento. Carica qui i PDF da far scaricare dal sito (contratti, informative, listini).");
  shell("documenti", "Documenti", null, el("div", {}, zone, el("div", { style: "height:16px" }), list));
}

// ---------------- messaggi ----------------
async function viewMessages() {
  const msgs = await api("/messaggi");
  const list = msgs.length ? el("div", { class: "card" }, msgs.map((m) => el("div", { class: `msg${m.read ? "" : " unread"}` },
    el("div", { class: "h" }, el("strong", {}, m.name), m.email ? el("a", { href: `mailto:${m.email}` }, m.email) : null,
      el("span", { class: "small muted" }, new Date(m.created_at.replace(" ", "T") + "Z").toLocaleString("it-IT")), el("span", { class: "spacer" }),
      el("button", { class: "btn btn-sm", onclick: guard(async () => { await api(`/messaggi/${m.id}`, { method: "PUT", body: { read: !m.read } }); await refreshStatus(); viewMessages(); }) }, m.read ? "Segna da leggere" : "Segna come letto"),
      el("button", { class: "btn btn-sm btn-danger", onclick: guard(async () => { if (!(await confirmBox("Eliminare il messaggio?", `Messaggio di ${m.name}.`))) return; await api(`/messaggi/${m.id}`, { method: "DELETE" }); await refreshStatus(); viewMessages(); }) }, "Elimina")),
    m.services ? el("p", { class: "small" }, m.services.startsWith("Modulo: ") ? m.services : `Interessato a: ${m.services}`) : null,
    el("p", { style: "white-space:pre-wrap" }, m.body || "(nessun testo)"),
    m.page ? el("p", { class: "small muted" }, `Inviato dalla pagina ${m.page}`) : null)))
    : el("div", { class: "empty" }, "Ancora nessun messaggio. Le richieste inviate dal modulo contatti del sito arrivano qui.");
  const importBtn = state.status.ftp ? el("button", { class: "btn", onclick: guard(async (e) => {
    e.currentTarget.disabled = true;
    const r = await api("/messaggi/importa", { method: "POST" });
    toast(r.added ? `${r.added} ${r.added === 1 ? "nuovo messaggio" : "nuovi messaggi"} dal sito.` : "Nessun nuovo messaggio.");
    await refreshStatus(); viewMessages();
  }) }, "Scarica messaggi dal sito") : null;
  shell("messaggi", "Messaggi", importBtn, el("div", {},
    state.status.mode === "aruba" ? el("p", { class: "small muted", style: "margin:0 0 14px" }, "Le richieste arrivano anche per email all'indirizzo indicato nelle Impostazioni. Con \"Scarica messaggi dal sito\" le vedi anche qui.") : null,
    list));
}

// ---------------- reindirizzamenti e indirizzi non trovati ----------------
async function viewRedirects() {
  const [list, missing] = await Promise.all([api("/reindirizzamenti"), api("/non-trovati")]);
  state.pages = await api("/pagine");
  const rows = el("tbody");
  const paintRows = () => rows.replaceChildren(...list.map((r, i) => el("tr", {},
    el("td", {}, el("input", { type: "text", value: r.from, "aria-label": "Vecchio indirizzo", placeholder: "/vecchia-pagina/", oninput: (e) => (r.from = e.target.value) })),
    el("td", { class: "muted", style: "text-align:center" }, "→"),
    el("td", {}, el("input", { type: "text", value: r.to, list: "link-options", "aria-label": "Nuovo indirizzo", placeholder: "/nuova-pagina/", oninput: (e) => (r.to = e.target.value) })),
    el("td", { style: "text-align:right" }, el("button", { class: "icon-btn danger", title: "Elimina", onclick: () => { list.splice(i, 1); paintRows(); } }, "✕")))));
  paintRows();
  const save = guard(async () => {
    const saved = await api("/reindirizzamenti", { method: "PUT", body: list });
    list.splice(0, list.length, ...saved); paintRows();
    toast("Reindirizzamenti salvati. Pubblica per attivarli sul sito."); await refreshStatus(); viewRedirects();
  });

  // prova di un indirizzo
  const testIn = el("input", { type: "text", id: "prova-url", placeholder: "/portfolio_page/qualcosa/" });
  const testOut = el("span", { class: "small" });
  const test = guard(async () => {
    if (!testIn.value.trim()) return;
    const r = await api(`/verifica?path=${encodeURIComponent(testIn.value.trim())}`);
    testOut.textContent = { page: `Pagina esistente: ${r.title}`, redirect: `Reindirizza (301) a ${r.to}`, file: "File del sito", "404": "Non trovato: aggiungi un reindirizzamento" }[r.kind];
    testOut.style.color = r.kind === "404" ? "var(--rosso)" : "var(--ok)";
  });
  testIn.addEventListener("keydown", (e) => { if (e.key === "Enter") test(); });

  // indirizzi non trovati
  const missingBox = el("div");
  function paintMissing(data) {
    const open = data.filter((m) => m.now.kind === "404");
    if (!open.length) { missingBox.replaceChildren(el("div", { class: "empty" }, data.length ? "Tutti gli indirizzi non trovati sono stati sistemati." : "Nessun indirizzo non trovato registrato finora.")); return; }
    missingBox.replaceChildren(el("div", { class: "table-wrap" }, el("table", { class: "list" },
      el("thead", {}, el("tr", {}, el("th", {}, "Indirizzo richiesto"), el("th", {}, "Volte"), el("th", { class: "hide-sm" }, "Ultima volta"), el("th", {}))),
      el("tbody", {}, open.map((m) => el("tr", {},
        el("td", {}, el("strong", {}, m.path), m.referrer ? el("div", { class: "small muted" }, `da ${m.referrer}`) : null, m.bot ? el("div", { class: "small muted" }, "visto da un motore di ricerca") : null),
        el("td", {}, String(m.count)),
        el("td", { class: "hide-sm small muted" }, new Date(m.last_seen.replace(" ", "T") + "Z").toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" })),
        el("td", { style: "text-align:right" }, el("div", { class: "row", style: "justify-content:flex-end" },
          el("button", { class: "btn btn-sm btn-primary", onclick: () => {
            const to = el("input", { id: "redir-to", type: "text", list: "link-options", placeholder: "/ oppure /portfolio/ …" });
            openModal(`Reindirizza ${m.path}`, el("div", {}, linkOptions(),
              el("div", { class: "field" }, el("label", { for: "redir-to" }, "Porta i visitatori a"), to,
                el("span", { class: "help" }, "Scegli la pagina nuova più simile al contenuto vecchio: Google trasferisce lì il posizionamento."))),
            [el("button", { class: "btn", onclick: closeModal }, "Annulla"),
              el("button", { class: "btn btn-primary", onclick: guard(async () => {
                if (!to.value.trim()) return toast("Indica dove portare i visitatori.", true);
                list.push({ from: m.path, to: to.value.trim() }); closeModal(); await save();
              }) }, "Crea reindirizzamento")], { narrow: true });
            to.focus();
          } }, "Reindirizza"),
          el("button", { class: "btn btn-sm", onclick: guard(async () => { await api("/non-trovati", { method: "PUT", body: { path: m.path } }); paintMissing(await api("/non-trovati")); }) }, "Ignora")))))))));
  }
  paintMissing(missing);

  const syncBtn = state.status.ftp ? el("button", { class: "btn", onclick: guard(async (e) => {
    e.currentTarget.disabled = true;
    const r = await api("/non-trovati/aggiorna", { method: "POST" });
    toast(`Registro aggiornato dal sito (${r.count} indirizzi).`); paintMissing(await api("/non-trovati")); e.currentTarget.disabled = false;
  }) }, "Aggiorna dal sito") : null;

  shell("reindirizzamenti", "Reindirizzamenti", null, el("div", { style: "display:grid; gap:28px; max-width:1000px" },
    linkOptions(),
    el("section", {},
      el("h2", { class: "sec" }, "Indirizzi non trovati"),
      el("div", { class: "row", style: "margin-bottom:12px" }, el("p", { class: "small muted", style: "margin:0; flex:1" },
        "Ogni volta che qualcuno (o Google) apre un indirizzo che non esiste, viene registrato qui. Reindirizzalo alla pagina più simile e non darà più errore."), syncBtn),
      missingBox),
    el("section", {},
      el("h2", { class: "sec" }, "Prova un indirizzo"),
      el("div", { class: "row" }, el("div", { style: "flex:1; min-width:220px" }, testIn), el("button", { class: "btn", onclick: test }, "Prova")), el("p", {}, testOut)),
    el("section", {},
      el("h2", { class: "sec" }, `Reindirizzamenti 301 (${list.length})`),
      el("p", { class: "small muted", style: "margin-top:0" }, "Vecchio indirizzo → nuovo. Con * alla fine copri un'intera sezione: /category/* porta tutte le pagine di /category/. Gli indirizzi precisi hanno la precedenza sulle sezioni."),
      el("div", { class: "table-wrap" }, el("table", { class: "list redirects" },
        el("thead", {}, el("tr", {}, el("th", {}, "Vecchio indirizzo"), el("th", {}), el("th", {}, "Nuovo indirizzo"), el("th", {}))), rows)),
      el("div", { class: "row", style: "margin-top:12px" },
        el("button", { class: "btn", onclick: () => { list.push({ from: "", to: "" }); paintRows(); rows.lastChild?.querySelector("input")?.focus(); } }, "+ Aggiungi"),
        el("button", { class: "btn btn-primary", onclick: save }, "Salva reindirizzamenti")))));
}

// ---------------- impostazioni ----------------
async function viewSettings() {
  const data = await api("/impostazioni");
  state.pages = await api("/pagine");
  // salvataggio automatico, come per i blocchi: nessuna modifica va persa se si preme subito "Pubblica"
  const saved = el("span", { class: "saved" });
  let timer = null, dirty = false;
  const saveNow = async () => {
    clearTimeout(timer);
    if (!dirty) return;
    dirty = false;
    await api("/impostazioni", { method: "PUT", body: data });
    saved.textContent = "Salvato"; saved.className = "saved ok";
    await refreshStatus();
  };
  state.pendingSave = saveNow;
  const schedule = () => { dirty = true; saved.textContent = "Modifiche…"; saved.className = "saved"; clearTimeout(timer); timer = setTimeout(guard(saveNow), 800); };
  const form = el("div", { class: "card", style: "padding:6px 20px 20px; max-width:860px" },
    linkOptions(),
    state.schema.settings.map((f) => renderField(f, data[f.name], (v) => {
      data[f.name] = v;
      if (f.name !== "maintenance") return schedule();
      dirty = true;
      guard(saveNow)().then(() => toast(v
        ? "Manutenzione attivata: premi Pubblica per mostrarla sul sito."
        : "Manutenzione disattivata: premi Pubblica per rimettere online il sito."));
    })),
    el("div", { class: "row", style: "margin-top:20px" }, el("button", { class: "btn btn-primary", onclick: guard(async () => {
      dirty = true; await saveNow(); toast("Impostazioni salvate. Pubblica per aggiornare il sito.");
    }) }, "Salva impostazioni"), saved));
  shell("impostazioni", "Impostazioni del sito", null, form);
}

// ---------------- account ----------------
function viewAccount() {
  const cur = el("input", { id: "pw-cur", type: "password", autocomplete: "current-password" });
  const next = el("input", { id: "pw-new", type: "password", autocomplete: "new-password", minlength: 10 });
  shell("account", "Account", null, el("div", { class: "card", style: "padding:6px 20px 20px; max-width:520px" },
    el("p", {}, `Collegato come ${state.user.email}`),
    el("div", { class: "field" }, el("label", { for: "pw-cur" }, "Password attuale"), cur),
    el("div", { class: "field" }, el("label", { for: "pw-new" }, "Nuova password"), next, el("span", { class: "help" }, "Almeno 10 caratteri.")),
    el("div", { class: "row", style: "margin-top:16px" }, el("button", { class: "btn btn-primary", onclick: guard(async () => {
      await api("/password", { method: "POST", body: { current: cur.value, next: next.value } }); cur.value = next.value = ""; toast("Password aggiornata.");
    }) }, "Cambia password"))));
}

boot().catch((e) => { app.replaceChildren(el("p", { class: "boot" }, `Errore: ${e.message}`)); });
