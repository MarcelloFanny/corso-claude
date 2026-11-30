document.documentElement.classList.add("js");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- menu mobile ---------- */
const toggle = document.querySelector(".nav-toggle");
const menu = document.getElementById("menu");
toggle.addEventListener("click", () => {
  const open = toggle.getAttribute("aria-expanded") === "true";
  toggle.setAttribute("aria-expanded", String(!open));
  menu.classList.toggle("is-open", !open);
});
menu.addEventListener("click", (e) => {
  if (e.target.tagName === "A") {
    toggle.setAttribute("aria-expanded", "false");
    menu.classList.remove("is-open");
  }
});

/* ---------- ingressi allo scroll ---------- */
const revealIO = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-in");
      revealIO.unobserve(entry.target);
    }
  });
}, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
document.querySelectorAll("[data-reveal], .split, .case").forEach((el) => {
  if (el.closest(".hero")) return;
  revealIO.observe(el);
});
// nella prima schermata gli elementi entrano subito, in sequenza
document.querySelectorAll(".hero [data-reveal], .hero .split").forEach((el, i) => {
  setTimeout(() => el.classList.add("is-in"), 150 + i * 140);
});

/* ---------- parole che ruotano ---------- */
const list = document.querySelector(".rotator-list");
if (list && !reduceMotion) {
  const items = list.children.length;
  let i = 0;
  setInterval(() => {
    i = (i + 1) % items;
    list.style.transform = `translateY(${-i * 1.3}em)`;
  }, 2600);
}

/* ---------- il sito che si costruisce ---------- */
// Ogni layout: [left, top, width, height] in percentuale della tela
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
const builder = document.querySelector(".builder");
const blocks = {};
document.querySelectorAll(".blk").forEach((el, idx) => {
  const key = [...el.classList].find((c) => c.startsWith("b-")).slice(2);
  blocks[key] = el;
  el.style.setProperty("--d", el.dataset.depth);
  el.style.transitionDelay = `${idx * 0.06}s, ${idx * 0.06}s, ${idx * 0.06}s, ${idx * 0.06}s, ${idx * 0.08}s, 0s`;
});
const layoutName = document.getElementById("layout-name");
const metaLine = document.querySelector(".meta-line i");
const CYCLE = 4200;
let current = 0;

function applyLayout(n) {
  const l = layouts[n];
  Object.entries(l.blocks).forEach(([key, [x, y, w, h]]) => {
    const el = blocks[key];
    el.style.left = x + "%"; el.style.top = y + "%";
    el.style.width = w + "%"; el.style.height = h + "%";
  });
  layoutName.textContent = l.name;
  metaLine.classList.remove("run"); void metaLine.offsetWidth; metaLine.classList.add("run");
}
applyLayout(0);
builder.style.setProperty("--cycle", CYCLE + "ms");
requestAnimationFrame(() => setTimeout(() => builder.classList.add("is-built"), 250));
if (!reduceMotion) {
  setInterval(() => { current = (current + 1) % layouts.length; applyLayout(current); }, CYCLE);

  // i blocchi seguono il mouse, ognuno con la sua profondità
  const canvas = document.querySelector(".builder-canvas");
  builder.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width - 0.5) * 18;
    const my = ((e.clientY - r.top) / r.height - 0.5) * 18;
    canvas.style.setProperty("--mx", mx.toFixed(2));
    canvas.style.setProperty("--my", my.toFixed(2));
  });
  builder.addEventListener("mouseleave", () => {
    canvas.style.setProperty("--mx", 0); canvas.style.setProperty("--my", 0);
  });
}

/* ---------- nastri scorrevoli: la velocità segue lo scroll ---------- */
const marquees = [...document.querySelectorAll(".marquee-track")].map((el, i) => ({ el, x: 0, dir: i % 2 ? 1 : -1 }));
let lastY = window.scrollY, boost = 0;

/* ---------- elementi legati allo scroll ---------- */
const header = document.querySelector(".site-header");
const progress = document.querySelector(".read-progress");
const method = document.querySelector(".method");
const steps = [...document.querySelectorAll(".step")];
const stepNow = document.getElementById("step-now");
const parallaxEls = [...document.querySelectorAll(".parallax")];

function onScroll() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.setProperty("--p", (y / max).toFixed(4));

  // header che si nasconde scendendo e ricompare risalendo
  header.classList.toggle("is-hidden", y > lastY && y > 400 && !menu.classList.contains("is-open"));
  boost = Math.min(Math.abs(y - lastY) * 0.6, 30);
  lastY = y;

  // avanzamento del metodo
  const r = method.getBoundingClientRect();
  const mp = Math.min(Math.max((innerHeight * 0.55 - r.top) / (r.height - innerHeight * 0.4), 0), 1);
  method.style.setProperty("--mp", mp.toFixed(3));
  let active = 0;
  steps.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.6) active = i; });
  steps.forEach((s, i) => s.classList.toggle("is-active", i === active));
  stepNow.textContent = active + 1;

  // parallasse nelle anteprime dei lavori
  parallaxEls.forEach((p) => {
    const b = p.parentElement.getBoundingClientRect();
    const off = Math.max(-40, Math.min(40, (b.top + b.height / 2 - innerHeight / 2) * -0.08));
    p.style.setProperty("--py", off.toFixed(1) + "px");
  });
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

if (!reduceMotion) {
  (function tick() {
    marquees.forEach((m) => {
      const half = m.el.scrollWidth / 2;
      m.x += m.dir * (0.6 + boost * 0.25);
      if (m.x <= -half) m.x += half;
      if (m.x >= 0) m.x -= half;
      m.el.style.transform = `translateX(${m.x}px)`;
    });
    boost *= 0.92;
    requestAnimationFrame(tick);
  })();
}

/* ---------- contatore 0 → 30 ---------- */
const counter = document.querySelector(".count");
const countIO = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  countIO.disconnect();
  const target = +counter.dataset.count;
  if (reduceMotion) { counter.textContent = target; return; }
  const start = performance.now(), dur = 1800;
  (function step(now) {
    const t = Math.min((now - start) / dur, 1);
    counter.textContent = Math.round(target * (1 - Math.pow(1 - t, 4)));
    if (t < 1) requestAnimationFrame(step);
  })(start);
}, { threshold: 0.5 });
countIO.observe(counter);

/* ---------- filtri dei lavori ---------- */
const filters = document.querySelectorAll(".filter");
const cases = document.querySelectorAll(".case");
filters.forEach((btn) => {
  btn.addEventListener("click", () => {
    filters.forEach((f) => f.classList.toggle("is-on", f === btn));
    const key = btn.dataset.filter;
    cases.forEach((c) => {
      const show = key === "all" || c.dataset.tags.split(" ").includes(key);
      c.classList.toggle("is-hidden", !show);
    });
  });
});

/* ---------- modulo: nell'anteprima non invia nulla ---------- */
const form = document.getElementById("form-preventivo");
if (form && !form.getAttribute("action")) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const note = document.getElementById("form-note");
    note.textContent = "Anteprima: il modulo verrà collegato all'invio reale delle email.";
    note.hidden = false;
  });
}
