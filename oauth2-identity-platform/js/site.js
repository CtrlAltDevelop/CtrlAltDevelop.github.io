// Page behaviour: lazy 3D hero, reveal-on-scroll, screenshot theme switch and tilt, copy button.
const root = document.documentElement;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// 3D hero loads after first paint; any failure (no WebGL, blocked module) falls back to CSS glow.
import("./hero.js").catch(() => root.classList.add("no-webgl"));

// Reveal sections as they scroll in.
const reveal = document.querySelectorAll(".reveal");
if (reduceMotion || !("IntersectionObserver" in window)) {
  reveal.forEach((el) => el.classList.add("in"));
} else {
  const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) { entry.target.classList.add("in"); io.unobserve(entry.target); }
  }), { threshold: 0.12 });
  reveal.forEach((el) => io.observe(el));
}

// Dark / light screenshots.
const gallery = document.querySelector(".gallery");
document.querySelectorAll("[data-shots]").forEach((button) => {
  button.addEventListener("click", () => {
    gallery.dataset.theme = button.dataset.shots;
    document.querySelectorAll("[data-shots]").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
  });
});

// Pointer tilt on the screenshot stack.
const stack = document.querySelector(".stack");
if (stack && !reduceMotion) {
  stack.addEventListener("pointermove", (e) => {
    const r = stack.getBoundingClientRect();
    stack.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`);
    stack.style.setProperty("--rx", `${(0.5 - (e.clientY - r.top) / r.height) * 8}deg`);
  });
  stack.addEventListener("pointerleave", () => { stack.style.removeProperty("--ry"); stack.style.removeProperty("--rx"); });
}

// Copy the quick-start commands.
document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", async () => {
    const text = document.getElementById(button.dataset.copy).innerText;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Press Ctrl/Cmd+C";
    }
    setTimeout(() => { button.textContent = "Copy"; }, 2000);
  });
});
