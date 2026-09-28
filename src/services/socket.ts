import { io, type Socket } from "socket.io-client";
import { getToken } from "./session";
import { resolveApiBaseUrl } from "./api";

let socket: Socket | null = null;

export type SocketLinkState = "idle" | "connecting" | "connected" | "reconnecting";

let linkState: SocketLinkState = "idle";
const linkListeners = new Set<(state: SocketLinkState) => void>();

function setLinkState(next: SocketLinkState) {
  if (linkState === next) return;
  linkState = next;
  linkListeners.forEach((listener) => listener(next));
}

export function getSocketLinkState(): SocketLinkState {
  return linkState;
}

export function onSocketLinkState(listener: (state: SocketLinkState) => void): () => void {
  linkListeners.add(listener);
  return () => linkListeners.delete(listener);
}

function bindLinkState(next: Socket) {
  next.on("connect", () => setLinkState("connected"));
  next.on("disconnect", () => setLinkState("reconnecting"));
  next.io.on("reconnect_attempt", () => setLinkState("reconnecting"));
  next.io.on("reconnect_failed", () => setLinkState("reconnecting"));
}

/** Opens (or reuses) a Socket.IO connection using the customer JWT. */
export function getSocket(): Socket | null {
  const token = getToken();
  if (!token) return null;
  if (socket && socket.connected) return socket;
  if (socket) {
    socket.auth = { token };
    setLinkState("reconnecting");
    socket.connect();
    return socket;
  }
  setLinkState("connecting");
  socket = io(resolveApiBaseUrl(), {
    path: "/customer-socket.io",
    auth: { token },
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 15000,
    transports: ["websocket", "polling"],
  });
  bindLinkState(socket);
  return socket;
}

/** Manual retry after a long drop. Reconnection itself is not capped. */
export function reconnectSocket(): void {
  const token = getToken();
  if (!token) return;
  if (!socket) {
    getSocket();
    return;
  }
  socket.auth = { token };
  setLinkState("reconnecting");
  socket.connect();
}

export function closeSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  setLinkState("idle");
}
