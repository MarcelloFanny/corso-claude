// ArchimediaLAB: animazioni e interazioni del sito. Funziona con qualunque combinazione di blocchi.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- menu mobile ---------- */
const toggle = $(".nav-toggle");
const menu = $("#menu");
if (toggle && menu) {
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    menu.classList.toggle("is-open", !open);
  });
  menu.addEventListener("click", (e) => {
    if (e.target.tagName === "A") { toggle.setAttribute("aria-expanded", "false"); menu.classList.remove("is-open"); }
  });
}

/* ---------- ingressi allo scroll (la prima schermata si anima in CSS) ---------- */
const waiting = new Set();
const reveal = (el) => { el.classList.add("is-in"); waiting.delete(el); revealIO.unobserve(el); };
const revealIO = new IntersectionObserver((entries) => {
  entries.forEach((entry) => { if (entry.isIntersecting) reveal(entry.target); });
}, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
$$("[data-reveal], .split, .case, .reveal-clip").forEach((el) => {
  if (el.closest(".hero")) return;
  waiting.add(el); revealIO.observe(el);
});
// riserva: se l'osservatore non risponde (es. sito mostrato dentro un riquadro), si controllano le posizioni allo scroll
function revealCheck() {
  if (!waiting.size) return;
  const h = innerHeight;
  for (const el of waiting) {
    if (el.closest("[hidden]")) continue; // pagina non visibile
    const r = el.getBoundingClientRect();
    if (r.top < h * 0.92 && r.bottom > 0) reveal(el);
  }
}
addEventListener("load", () => setTimeout(revealCheck, 600));

/* utilità: lavora solo mentre l'elemento è sullo schermo.
   Se il browser non dà informazioni, l'animazione resta attiva: meglio in movimento che ferma. */
const visible = new WeakMap();
const visIO = new IntersectionObserver((entries) => entries.forEach((e) => visible.set(e.target, e.isIntersecting)));
const watch = (el) => { visIO.observe(el); };
const onScreen = (el) => visible.get(el) !== false;

/* ---------- parole che ruotano ---------- */
$$(".rotator").forEach((rot) => {
  const list = $(".rotator-list", rot);
  if (!list || reduceMotion || list.children.length < 2) return;
  watch(rot);
  let i = 0;
  setInterval(() => {
    if (!onScreen(rot)) return;
    i = (i + 1) % list.children.length;
    list.style.transform = `translateY(${-i * 1.3}em)`;
  }, 2600);
});

/* ---------- il sito che si costruisce ---------- */
const layouts = [
  { name: "01 / Vetrina", blocks: {
    nav: [0, 0, 100, 7], hero: [0, 11, 100, 40], title: [6, 19, 52, 8], text1: [6, 31, 40, 3], text2: [6, 37, 30, 3],
    cta: [6, 43, 16, 5], side: [72, 56, 28, 44], card1: [0, 56, 22, 44], card2: [24, 56, 22, 44], card3: [48, 56, 22, 44] } },
  { name: "02 / Editoriale", blocks: {
    nav: [0, 0, 100, 7], hero: [52, 11, 48, 58], title: [0, 13, 46, 16], text1: [0, 34, 44, 3], text2: [0, 40, 36, 3],
    cta: [0, 48, 18, 6], side: [0, 62, 22, 38], card1: [24, 62, 24, 18], card2: [24, 82, 24, 18], card3: [52, 73, 48, 27] } },
  { name: "03 / Catalogo", blocks: {
    nav: [0, 0, 100, 7], hero: [0, 38, 32, 62], title: [0, 12, 58, 9], text1: [0, 25, 40, 3], text2: [0, 31, 28, 3],
    cta: [80, 12, 20, 9], side: [34, 38, 32, 30], card1: [68, 38, 32, 30], card2: [34, 70, 32, 30], card3: [68, 70, 32, 30] } },
];
$$(".builder").forEach((builder) => {
  const canvas = $(".builder-canvas", builder);
  const blocks = {};
  $$(".blk", builder).forEach((el, idx) => {
    blocks[[...el.classList].find((c) => c.startsWith("b-")).slice(2)] = el;
    el.style.setProperty("--d", el.dataset.depth);
    el.style.transitionDelay = `${idx * 0.06}s, ${idx * 0.06}s, ${idx * 0.06}s, ${idx * 0.06}s, ${idx * 0.08}s, 0s`;
  });
  const nameEl = $(".meta-value", builder);
  const line = $(".meta-line i", builder);
  const CYCLE = 4200;
  let current = 0;
  const apply = (n) => {
    Object.entries(layouts[n].blocks).forEach(([k, [x, y, w, h]]) => {
      const st = blocks[k]?.style;
      if (st) { st.left = x + "%"; st.top = y + "%"; st.width = w + "%"; st.height = h + "%"; }
    });
    if (nameEl) nameEl.textContent = layouts[n].name;
    if (!reduceMotion && line?.animate) line.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: CYCLE, easing: "linear", fill: "forwards" });
  };
  apply(0);
  requestAnimationFrame(() => setTimeout(() => builder.classList.add("is-built"), 200));
  if (reduceMotion) return;
  watch(builder);
  setInterval(() => { if (onScreen(builder)) { current = (current + 1) % layouts.length; apply(current); } }, CYCLE);
  let rect = null;
  builder.addEventListener("mouseenter", () => { rect = canvas.getBoundingClientRect(); });
  builder.addEventListener("mousemove", (e) => {
    if (!rect) return;
    canvas.style.setProperty("--mx", (((e.clientX - rect.left) / rect.width - 0.5) * 18).toFixed(2));
    canvas.style.setProperty("--my", (((e.clientY - rect.top) / rect.height - 0.5) * 18).toFixed(2));
  });
  builder.addEventListener("mouseleave", () => { rect = null; canvas.style.setProperty("--mx", 0); canvas.style.setProperty("--my", 0); });
});

/* ---------- elementi legati allo scroll: una sola lettura per fotogramma ---------- */
const header = $(".site-header");
const progress = $(".read-progress");
const methods = $$(".method").map((m) => ({ el: m, steps: $$(".step", m), now: $(".step-now", m) }));
const visuals = $$(".case-visual:not(.has-image)");
const marquees = $$(".marquee-track").map((el, i) => ({ el, box: el.parentElement, x: 0, half: 0, dir: i % 2 ? 1 : -1 }));
[...methods.map((m) => m.el), ...visuals, ...marquees.map((m) => m.box)].forEach(watch);

let docH = 0, viewH = innerHeight;
const measure = () => {
  docH = document.documentElement.scrollHeight - innerHeight;
  viewH = innerHeight;
  marquees.forEach((m) => { m.half = m.el.scrollWidth / 2; });
};
new ResizeObserver(measure).observe(document.body);
measure();

let lastY = scrollY, boost = 0, ticking = false;
function update() {
  ticking = false;
  const y = scrollY;
  progress?.style.setProperty("--p", docH > 0 ? (y / docH).toFixed(4) : 0);
  header?.classList.toggle("is-hidden", y > lastY && y > 400 && !menu?.classList.contains("is-open"));
  boost = Math.min(Math.abs(y - lastY) * 0.6, 30);
  lastY = y;
  revealCheck();
  methods.forEach((m) => {
    if (visible.get(m.el) === false) return;
    const r = m.el.getBoundingClientRect();
    m.el.style.setProperty("--mp", Math.min(Math.max((viewH * 0.55 - r.top) / (r.height - viewH * 0.4), 0), 1).toFixed(3));
    let active = 0;
    m.steps.forEach((s, i) => { if (s.getBoundingClientRect().top < viewH * 0.6) active = i; });
    m.steps.forEach((s, i) => s.classList.toggle("is-active", i === active));
    if (m.now) m.now.textContent = active + 1;
  });
  visuals.forEach((v) => {
    if (visible.get(v) === false || !v.firstElementChild) return;
    const b = v.getBoundingClientRect();
    v.firstElementChild.style.setProperty("--py", Math.max(-40, Math.min(40, (b.top + b.height / 2 - viewH / 2) * -0.08)).toFixed(1) + "px");
  });
}
addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
update();

if (!reduceMotion && marquees.length) {
  (function tick() {
    marquees.forEach((m) => {
      if (!onScreen(m.box) || !m.half) return;
      m.x += m.dir * (0.6 + boost * 0.25);
      if (m.x <= -m.half) m.x += m.half;
      if (m.x >= 0) m.x -= m.half;
      m.el.style.transform = `translate3d(${m.x.toFixed(1)}px,0,0)`;
    });
    boost *= 0.92;
    requestAnimationFrame(tick);
  })();
}

/* ---------- numero grande: conta fino al valore ---------- */
$$(".count[data-count]").forEach((counter) => {
  const target = +counter.dataset.count;
  if (reduceMotion) return;
  counter.textContent = "0";
  const io = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    io.disconnect();
    const start = performance.now(), dur = 1800;
    (function step(now) {
      const t = Math.min((now - start) / dur, 1);
      counter.textContent = Math.round(target * (1 - Math.pow(1 - t, 4)));
      if (t < 1) requestAnimationFrame(step);
    })(start);
  }, { threshold: 0.5 });
  io.observe(counter);
});

/* ---------- filtri dei lavori ---------- */
$$(".work").forEach((work) => {
  const filters = $$(".filter", work), cases = $$(".case", work);
  filters.forEach((btn) => btn.addEventListener("click", () => {
    filters.forEach((f) => f.classList.toggle("is-on", f === btn));
    cases.forEach((c) => c.classList.toggle("is-hidden", !(btn.dataset.filter === "all" || c.dataset.tags === btn.dataset.filter)));
  }));
});

/* ---------- modulo contatti e moduli personalizzati ---------- */
$$(".contact-form, .cms-form").forEach((form) => {
  const note = $(".form-note", form);
  const custom = form.classList.contains("cms-form");
  const okMsg = form.dataset.success || "Grazie! Abbiamo ricevuto la richiesta e ti risponderemo a breve.";
  const show = (msg, error) => { note.textContent = msg; note.hidden = false; note.classList.toggle("is-error", !!error); if (custom) note.scrollIntoView({ block: "center", behavior: "smooth" }); };
  const params = new URLSearchParams(location.search);
  const mine = !custom || params.get("modulo") === form.id.replace("modulo-", "");
  if (mine && params.has("inviato")) show(okMsg);
  if (mine && params.has("errore")) show(custom ? "Invio non riuscito: controlla i campi obbligatori e riprova." : "Invio non riuscito: controlla nome ed email e riprova.", true);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    // scelte multiple obbligatorie: almeno una casella
    for (const first of $$("[data-one-required]", form)) {
      const group = $$(`input[name="${first.name}"]`, form);
      if (!group.some((x) => x.checked)) { show(`Seleziona almeno una voce in "${first.closest("fieldset").querySelector("legend").textContent.replace("*", "").trim()}".`, true); first.focus(); return; }
    }
    const btn = $("button[type=submit]", form);
    btn.disabled = true;
    try {
      const res = await fetch(form.action, { method: "POST", headers: { Accept: "application/json" }, body: new URLSearchParams(new FormData(form)) });
      const data = await res.json();
      show(data.ok && custom ? okMsg : data.message, !data.ok);
      if (data.ok) form.reset();
    } catch {
      show("Invio non riuscito. Riprova o scrivici via email.", true);
    } finally { btn.disabled = false; }
  });
});
