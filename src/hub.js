import { WebSocketServer } from "ws";

// Tiny broadcast hub. Clients only get a "changed" ping and refetch,
// so the JSON file stays the single source of truth.
export function attachHub(server) {
  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", (socket) => {
    socket.isAlive = true;
    socket.on("pong", () => (socket.isAlive = true));
    socket.send(JSON.stringify({ type: "hello" }));
  });

  // proxies drop idle sockets, so ping every 25s and cull dead ones
  const timer = setInterval(() => {
    for (const socket of wss.clients) {
      if (!socket.isAlive) {
        socket.terminate();
        continue;
      }
      socket.isAlive = false;
      socket.ping();
    }
  }, 25000);
  wss.on("close", () => clearInterval(timer));

  return {
    broadcast(message) {
      const payload = JSON.stringify(message);
      for (const socket of wss.clients) {
        if (socket.readyState === 1) socket.send(payload);
      }
    },
  };
}
