import { Hono } from "hono";
import crud from "../api/v1/appointments/end-points.js";
import { readAll, pickCurrent, STATUSES } from "./store.js";

const routes = new Hono();

// registrations are handled one at a time so two patients never get the same number
let busy = Promise.resolve();
const exclusive = (task) => {
  const run = busy.then(task);
  busy = run.catch(() => {});
  return run;
};

// writes go through the generated KeshavSoft CRUD router
function writeThroughCrud(path, method, body) {
  return crud.request(path, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function cleanMobile(value) {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
}

routes.post("/register", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const patientName = String(body.patientName ?? "").trim().replace(/\s+/g, " ");
  const mobile = cleanMobile(body.mobile);

  const errors = {};
  if (patientName.length < 2 || patientName.length > 60) {
    errors.patientName = "Enter the patient's name (2 to 60 characters)";
  }
  if (!/^\d{10}$/.test(mobile)) {
    errors.mobile = "Enter a 10 digit mobile number";
  }
  if (Object.keys(errors).length) return c.json({ errors }, 400);

  const record = await exclusive(async () => {
    const rows = await readAll();
    const next = rows.reduce((max, row) => Math.max(max, row.appointmentNo), 0) + 1;
    const row = {
      id: next,
      appointmentNo: next,
      patientName,
      mobile,
      status: "Waiting",
      registeredAt: new Date().toISOString(),
      calledAt: null,
    };
    await writeThroughCrud("/", "POST", row);
    return row;
  });

  return c.json(record, 201);
});

routes.post("/appointments/:id/call", async (c) => {
  const rows = await readAll();
  const row = rows.find((item) => String(item.id) === c.req.param("id"));
  if (!row) return c.json({ error: "Appointment not found" }, 404);
  if (row.status === "Completed") {
    return c.json({ error: "This appointment is already completed" }, 409);
  }

  const res = await writeThroughCrud(`/${row.id}`, "PUT", {
    status: "Called",
    calledAt: new Date().toISOString(),
  });
  return c.json(await res.json());
});

routes.get("/display", async (c) => {
  const rows = await readAll();
  const upNext = rows
    .filter((row) => row.status === "Waiting")
    .sort((a, b) => a.appointmentNo - b.appointmentNo)
    .slice(0, 5);
  return c.json({ current: pickCurrent(rows), upNext, waiting: rows.filter((r) => r.status === "Waiting").length });
});

// reject bad status values coming in through the generic CRUD routes too
export async function checkStatus(c, next) {
  if (c.req.method === "PUT" || c.req.method === "POST") {
    const body = await c.req.json().catch(() => ({}));
    if (body.status !== undefined && !STATUSES.includes(body.status)) {
      return c.json({ error: `status must be one of ${STATUSES.join(", ")}` }, 400);
    }
  }
  await next();
}

export default routes;
