import fs from "node:fs";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import crud from "./api/v1/appointments/end-points.js";
import queue, { checkStatus } from "./src/queue-routes.js";
import { attachHub } from "./src/hub.js";

const port = Number(process.env.PORT ?? 3000);

// first boot on a fresh checkout / host
if (!fs.existsSync("data/appointments.json")) {
  fs.mkdirSync("data", { recursive: true });
  fs.writeFileSync("data/appointments.json", "[]\n");
}

const app = new Hono();
let hub = { broadcast() {} };

// any successful write, from any route, tells open screens to refresh
app.use("/api/*", async (c, next) => {
  await next();
  if (c.req.method !== "GET" && c.res.status < 400) hub.broadcast({ type: "changed" });
});

app.use("/api/v1/appointments/*", checkStatus);
app.route("/api/v1/appointments", crud);
app.route("/api", queue);

app.get("/health", (c) => c.text("ok"));
app.get("/display", serveStatic({ path: "./public/display.html" }));
app.use("/*", serveStatic({ root: "./public" }));

const server = serve({ fetch: app.fetch, port }, () => {
  console.log(`Clinic Queue running on http://localhost:${port}`);
});
hub = attachHub(server);
