import { readFile } from "node:fs/promises";

const dataUrl = new URL("../data/appointments.json", import.meta.url);

export async function readAll() {
  return JSON.parse(await readFile(dataUrl, "utf8"));
}

export const STATUSES = ["Waiting", "Called", "Completed"];

// the appointment being served right now = most recently called one
export function pickCurrent(rows) {
  return (
    rows
      .filter((row) => row.status === "Called" && row.calledAt)
      .sort((a, b) => b.calledAt.localeCompare(a.calledAt))[0] ?? null
  );
}
