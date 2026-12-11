import { api } from "./api.js";
import { connectLive, liveLabel } from "./live.js";
import { render } from "./ui.js";
import { sound } from "./sound.js";
import { pad, firstName } from "./format.js";

let lastCall = null; // "id:calledAt" of whatever is on screen
let loaded = false;

const ring = () => ({ tagName: "span", classList: "ring" });

function nowSpec(current, swap) {
  if (!current) {
    return {
      tagName: "div",
      classList: "call-card idle",
      children: [
        {
          tagName: "div",
          classList: "number-wrap",
          children: [ring(), { tagName: "div", classList: "number-disc", children: [{ tagName: "div", classList: "number", textContent: "Please wait" }] }],
        },
        { tagName: "p", classList: "hint", textContent: "The next patient will be called shortly" },
        { tagName: "div", classList: "dots", children: [{ tagName: "i" }, { tagName: "i" }, { tagName: "i" }] },
      ],
    };
  }
  return {
    tagName: "div",
    classList: `call-card ${swap ? "swap" : ""}`,
    children: [
      {
        tagName: "div",
        classList: "number-wrap",
        children: [
          ring(), ring(), ring(),
          { tagName: "div", classList: "number-disc", children: [{ tagName: "div", classList: "number", textContent: pad(current.appointmentNo) }] },
        ],
      },
      { tagName: "h2", classList: "name", textContent: current.patientName },
      { tagName: "span", classList: "pill pill-called", textContent: current.status },
      { tagName: "p", classList: "hint", textContent: "Please proceed to the doctor's room" },
    ],
  };
}

function nextSpec(data) {
  const items = data.upNext.length
    ? data.upNext.map((row, i) => ({
        tagName: "li",
        attributes: { style: `animation-delay:${i * 60}ms` },
        children: [
          { tagName: "b", textContent: pad(row.appointmentNo) },
          { tagName: "span", textContent: firstName(row.patientName) },
        ],
      }))
    : [{ tagName: "li", classList: "none", textContent: "No one is waiting" }];

  return {
    tagName: "div",
    children: [
      { tagName: "h2", textContent: "Up next" },
      { tagName: "p", classList: "count", textContent: `${data.waiting} waiting` },
      { tagName: "ol", children: items },
    ],
  };
}

async function refresh() {
  let data;
  try {
    data = await api.display();
  } catch {
    return;
  }

  const key = data.current ? `${data.current.id}:${data.current.calledAt}` : null;
  const isNewCall = loaded && key !== null && key !== lastCall;

  if (key !== lastCall || !loaded) render("now", nowSpec(data.current, isNewCall));
  render("next", nextSpec(data));

  if (isNewCall) {
    sound.announce(`Appointment number ${data.current.appointmentNo}. ${data.current.patientName}, please proceed to the doctor's room.`);
  }
  lastCall = key;
  loaded = true;
}

// sound toggle + the first-click unlock
const toggle = document.getElementById("sound");
const hint = document.getElementById("sound-hint");

function paintToggle() {
  toggle.classList.toggle("on", sound.enabled);
  toggle.textContent = sound.enabled ? "Sound on" : "Sound off";
}
document.addEventListener(
  "click",
  (event) => {
    hint.remove();
    if (event.target === toggle) return;
    if (!sound.enabled) {
      sound.enable();
      paintToggle();
    }
  },
  { once: true }
);
toggle.addEventListener("click", () => {
  sound.enabled ? sound.disable() : sound.enable();
  paintToggle();
});

const clock = document.getElementById("clock");
const tick = () => (clock.textContent = new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", second: "2-digit" }));
tick();
setInterval(tick, 1000);

const liveEl = document.getElementById("live");
connectLive({
  onChange: refresh,
  onState(value) {
    liveEl.dataset.state = value;
    liveEl.querySelector("span:last-child").textContent = liveLabel(value);
  },
});
