// WebSocket client. The server only says "something changed",
// callers decide what to refetch.
export function connectLive({ onChange, onState }) {
  let retry = 0;

  function open() {
    const scheme = location.protocol === "https:" ? "wss" : "ws";
    const socket = new WebSocket(`${scheme}://${location.host}/ws`);

    socket.addEventListener("open", () => {
      retry = 0;
      onState("live");
      onChange(); // catch up on anything missed while offline
    });
    socket.addEventListener("message", (event) => {
      if (JSON.parse(event.data).type === "changed") onChange();
    });
    socket.addEventListener("close", () => {
      onState("offline");
      setTimeout(open, Math.min(1000 * 2 ** retry++, 8000));
    });
  }

  open();
}

export function liveLabel(state) {
  return state === "live" ? "Live" : state === "offline" ? "Reconnecting" : "Connecting";
}
