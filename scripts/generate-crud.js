// Builds the appointments CRUD endpoints from input/api.json
// using KeshavSoft's json-api-builder-create-endpoints.
import fs from "node:fs";
import path from "node:path";
import { createEndpoints } from "json-api-builder-create-endpoints";

const root = process.cwd();
const dataFile = path.join(root, "data", "appointments.json");

// keep existing appointments, only seed on the first run
if (!fs.existsSync(dataFile)) {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  fs.copyFileSync(path.join(root, "input", "data", "appointments.json"), dataFile);
}

createEndpoints({ clientRoot: root, outputRoot: root });
console.log("endpoints written to api/v1/appointments");
