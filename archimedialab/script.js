// Menu mobile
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

// La leva: scorrendo la pagina il sito "solleva" il mondo
const arm = document.querySelector(".lever-arm");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (arm && !reduceMotion) {
  const update = () => {
    const progress = Math.min(window.scrollY / (window.innerHeight * 0.6), 1);
    // da 7° (sito appoggiato) a -9° (mondo sollevato)
    arm.style.setProperty("--tilt", `${7 - progress * 16}deg`);
  };
  window.addEventListener("scroll", update, { passive: true });
  update();
}

// Spirale di Archimede r = a + bθ
const spiral = document.getElementById("spiral-path");
if (spiral) {
  const turns = 5, steps = 600, b = 100 / (turns * 2 * Math.PI);
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * turns * 2 * Math.PI;
    const r = 2 + b * t;
    d += `${i ? "L" : "M"}${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`;
  }
  spiral.setAttribute("d", d);
  if (!reduceMotion) {
    const len = spiral.getTotalLength();
    spiral.style.strokeDasharray = len;
    spiral.style.strokeDashoffset = len;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        spiral.style.transition = "stroke-dashoffset 2.4s ease-out";
        spiral.style.strokeDashoffset = 0;
        io.disconnect();
      }
    }, { threshold: 0.4 });
    io.observe(spiral);
  }
}

// Filtri dei lavori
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
