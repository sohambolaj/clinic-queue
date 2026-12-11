export const pad = (n) => String(n).padStart(3, "0");

export function formatMobile(value) {
  const digits = String(value ?? "");
  return digits.length === 10 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;
}

export function formatTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

// first name only, used on the public screen for people who are still waiting
export const firstName = (name) => String(name ?? "").split(" ")[0];
