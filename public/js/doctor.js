import { api } from "./api.js";
import { connectLive, liveLabel } from "./live.js";
import { render, bindEvents, toast, tween } from "./ui.js";
import { pad, formatMobile, formatTime } from "./format.js";

const state = { rows: [], tab: "All", armed: null, seen: new Map(), firstLoad: true };
const TABS = ["All", "Waiting", "Called", "Completed"];

const button = (label, action, id, cls = "btn-ghost") => ({
  tagName: "button",
  classList: `btn ${cls}`,
  textContent: label,
  attributes: { type: "button", "data-action": action, "data-id": id },
});

function actionsFor(row) {
  if (row.status === "Waiting") return [button("Call", "call", row.id, "btn-primary")];
  if (row.status === "Called") {
    return [
      button("Call again", "call", row.id),
      button("Complete", "complete", row.id, "btn-primary"),
    ];
  }
  return [button("Reopen", "reset", row.id)];
}

function rowSpec(row, motion) {
  const armed = state.armed === row.id;
  return {
    tagName: "article",
    classList: `row status-${row.status.toLowerCase()} ${motion}`,
    attributes: { "data-id": row.id },
    children: [
      { tagName: "div", classList: "token", textContent: pad(row.appointmentNo) },
      {
        tagName: "div",
        classList: "who",
        children: [
          { tagName: "p", classList: "who-name", textContent: row.patientName },
          {
            tagName: "p",
            classList: "who-meta",
            textContent: `${formatMobile(row.mobile)} · registered ${formatTime(row.registeredAt)}`,
          },
        ],
      },
      {
        tagName: "span",
        classList: `pill pill-${row.status.toLowerCase()} ${motion === "changed" ? "flash" : ""}`,
        textContent: row.status,
      },
      {
        tagName: "div",
        classList: "actions",
        children: [
          ...actionsFor(row),
          button(armed ? "Sure?" : "Remove", "remove", row.id, `btn-quiet ${armed ? "armed" : ""}`),
        ],
      },
    ],
  };
}

const emptySpec = (filtered) => ({
  tagName: "div",
  classList: "empty",
  children: [
    {
      tagName: "p",
      children: [
        { tagName: "strong", textContent: filtered ? "Nothing here right now" : "No appointments yet" },
        { tagName: "span", textContent: filtered ? "Try another tab." : "Register the first patient to get started." },
      ],
    },
  ],
});

function paint() {
  const counts = { All: state.rows.length };
  for (const status of TABS.slice(1)) counts[status] = state.rows.filter((r) => r.status === status).length;

  render("tabs", {
    tagName: "div",
    classList: "tabs",
    children: TABS.map((name) => ({
      tagName: "button",
      classList: `tab ${state.tab === name ? "on" : ""}`,
      attributes: { type: "button", "data-tab": name },
      children: [name, { tagName: "em", textContent: counts[name] }],
    })),
  });

  for (const [key, value] of [["waiting", counts.Waiting], ["called", counts.Called], ["completed", counts.Completed]]) {
    tween(document.querySelector(`#stat-${key}`), value);
  }

  const visible = state.rows
    .filter((row) => state.tab === "All" || row.status === state.tab)
    .sort((a, b) => b.appointmentNo - a.appointmentNo);

  const specs = visible.map((row) => {
    const before = state.seen.get(row.id);
    const motion = state.firstLoad ? "" : before === undefined ? "enter" : before !== row.status ? "changed" : "";
    return rowSpec(row, motion);
  });

  render("list", { tagName: "div", children: specs.length ? specs : [emptySpec(state.rows.length > 0)] });
  state.seen = new Map(state.rows.map((row) => [row.id, row.status]));
  state.firstLoad = false;
}

async function refresh() {
  try {
    state.rows = await api.list();
    paint();
  } catch {
    toast("Could not load appointments", "error");
  }
}

async function run(task, success) {
  try {
    const result = await task();
    if (success) toast(success(result));
    await refresh();
  } catch (error) {
    toast(error.message, "error");
  }
}

const byId = (el) => Number(el.dataset.id);
const find = (id) => state.rows.find((row) => row.id === id);

const actions = {
  async register(event) {
    event.preventDefault();
    const form = event.target;
    const submit = form.querySelector("button[type=submit]");
    form.querySelectorAll(".field").forEach((f) => f.classList.remove("invalid"));
    form.querySelectorAll("small").forEach((s) => (s.textContent = ""));

    submit.disabled = true;
    try {
      const row = await api.register(form.patientName.value, form.mobile.value);
      form.reset();
      form.patientName.focus();
      toast(`Appointment ${pad(row.appointmentNo)} issued to ${row.patientName}`);
      await refresh();
    } catch (error) {
      for (const [name, message] of Object.entries(error.fields ?? {})) {
        const field = form.querySelector(`[name=${name}]`).closest(".field");
        field.classList.add("invalid");
        field.querySelector("small").textContent = message;
      }
      if (!error.fields) toast(error.message, "error");
    } finally {
      submit.disabled = false;
    }
  },

  call: (el) =>
    run(() => api.call(byId(el)), () => `Calling ${find(byId(el))?.patientName ?? "patient"}`),
  complete: (el) => run(() => api.setStatus(byId(el), "Completed"), () => "Marked as completed"),
  reset: (el) => run(() => api.setStatus(byId(el), "Waiting"), () => "Moved back to waiting"),

  remove(el) {
    const id = byId(el);
    if (state.armed !== id) {
      state.armed = id;
      paint();
      setTimeout(() => {
        if (state.armed === id) {
          state.armed = null;
          paint();
        }
      }, 2500);
      return;
    }
    state.armed = null;
    run(() => api.remove(id), () => "Appointment removed");
  },

  pickTab(el) {
    state.tab = el.dataset.tab;
    paint();
  },
};

// dom-primitive-bindings hands us one delegated listener per event type;
// work out which button was hit from the event target
function onClick(event) {
  const tab = event.target.closest("[data-tab]");
  if (tab) return actions.pickTab(tab);
  const control = event.target.closest("[data-action]");
  if (control) actions[control.dataset.action]?.(control);
}

function onSubmit(event) {
  if (event.target.id === "register-form") actions.register(event);
}

bindEvents(
  "app",
  [
    { event: "click", action: "onClick" },
    { event: "submit", action: "onSubmit" },
  ],
  { onClick, onSubmit }
);

const liveEl = document.getElementById("live");
connectLive({
  onChange: refresh,
  onState(value) {
    liveEl.dataset.state = value;
    liveEl.querySelector("span:last-child").textContent = liveLabel(value);
  },
});
