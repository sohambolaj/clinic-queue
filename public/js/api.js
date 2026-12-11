async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { "content-type": "application/json" },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error ?? "Something went wrong");
    error.fields = data.errors;
    throw error;
  }
  return data;
}

export const api = {
  list: () => request("/api/v1/appointments"),
  register: (patientName, mobile) =>
    request("/api/register", { method: "POST", body: { patientName, mobile } }),
  call: (id) => request(`/api/appointments/${id}/call`, { method: "POST" }),
  setStatus: (id, status) =>
    request(`/api/v1/appointments/${id}`, { method: "PUT", body: { status } }),
  remove: (id) => request(`/api/v1/appointments/${id}`, { method: "DELETE" }),
  display: () => request("/api/display"),
};
