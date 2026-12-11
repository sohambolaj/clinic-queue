import { jsonToDom, bindEvents } from "/vendor/keshavsoft.js";

// replace whatever is inside a container with a fresh spec
export function render(targetHtmlId, jsonSpec) {
  document.getElementById(targetHtmlId).replaceChildren();
  jsonToDom({ jsonSpec, targetHtmlId });
}

export { bindEvents };

export function toast(message, kind = "info") {
  const el = document.createElement("div");
  el.className = `toast ${kind === "error" ? "error" : ""}`;
  el.textContent = message;
  document.getElementById("toasts").append(el);
  setTimeout(() => {
    el.classList.add("leaving");
    el.addEventListener("animationend", () => el.remove());
  }, 3200);
}

// small count-up so the numbers don't just jump
export function tween(el, to) {
  const from = Number(el.textContent) || 0;
  if (from === to) return;
  const start = performance.now();
  const step = (now) => {
    const t = Math.min((now - start) / 450, 1);
    el.textContent = Math.round(from + (to - from) * (1 - (1 - t) ** 3));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
